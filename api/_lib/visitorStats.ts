import type { VercelRequest } from "@vercel/node";

const SITE_VISITORS_KEY = "visit:unique-ips";
const SITE_VIEWS_KEY = "visit:total-views";

function getUpstashConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function isVisitorStatsConfigured(): boolean {
  return getUpstashConfig() !== null;
}

async function upstashCommand(...args: string[]): Promise<unknown> {
  const config = getUpstashConfig();
  if (!config) throw new Error("Redis is not configured");

  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  const text = await response.text();
  const data = JSON.parse(text) as { result?: unknown; error?: string };
  if (!response.ok || data.error) {
    throw new Error(data.error ?? `Upstash failed (${response.status})`);
  }
  return data.result;
}

function normalizePath(path: string | undefined): string {
  if (!path || path === "/") return "/";
  const trimmed = path.trim();
  if (!trimmed) return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function pathVisitorsKey(path: string): string {
  return `visit:path:${encodeURIComponent(path)}:ips`;
}

function pathViewsKey(path: string): string {
  return `visit:path:${encodeURIComponent(path)}:views`;
}

export function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0]?.trim() || "unknown";
  }

  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }

  return req.socket?.remoteAddress ?? "unknown";
}

export function isAuthorizedAdmin(req: VercelRequest): boolean {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return req.headers.authorization === `Bearer ${secret}`;
}

export type VisitorTrackResult = {
  path: string;
  ip: string;
  isNewVisitor: boolean;
  uniqueVisitors: number;
  totalViews: number;
};

export type VisitorStats = {
  path: string;
  uniqueVisitors: number;
  totalViews: number;
  siteUniqueVisitors: number;
  siteTotalViews: number;
};

export async function trackVisitor(
  ip: string,
  rawPath?: string,
): Promise<VisitorTrackResult> {
  const path = normalizePath(rawPath);
  const pathVisitors = pathVisitorsKey(path);
  const pathViews = pathViewsKey(path);

  await upstashCommand("SADD", SITE_VISITORS_KEY, ip);
  const addedToPath = Number(await upstashCommand("SADD", pathVisitors, ip));
  await upstashCommand("INCR", SITE_VIEWS_KEY);
  const pathViewCount = Number(await upstashCommand("INCR", pathViews));
  const uniqueVisitors = Number(await upstashCommand("SCARD", pathVisitors));

  return {
    path,
    ip,
    isNewVisitor: addedToPath === 1,
    uniqueVisitors,
    totalViews: pathViewCount,
  };
}

export async function getVisitorStats(rawPath?: string): Promise<VisitorStats> {
  const path = normalizePath(rawPath);
  const pathVisitors = pathVisitorsKey(path);
  const pathViews = pathViewsKey(path);

  const [uniqueVisitors, totalViews, siteUniqueVisitors, siteTotalViews] =
    await Promise.all([
      Number(await upstashCommand("SCARD", pathVisitors)),
      Number(await upstashCommand("GET", pathViews)),
      Number(await upstashCommand("SCARD", SITE_VISITORS_KEY)),
      Number(await upstashCommand("GET", SITE_VIEWS_KEY)),
    ]);

  return {
    path,
    uniqueVisitors,
    totalViews: totalViews || 0,
    siteUniqueVisitors,
    siteTotalViews: siteTotalViews || 0,
  };
}

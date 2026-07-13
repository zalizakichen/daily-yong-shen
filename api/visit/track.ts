import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  getClientIp,
  isVisitorStatsConfigured,
  trackVisitor,
} from "../_lib/visitorStats.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!isVisitorStatsConfigured()) {
    res.status(503).json({
      error: "Visitor stats storage is not configured. Connect Upstash Redis on Vercel.",
    });
    return;
  }

  try {
    const ip = getClientIp(req);
    const path =
      typeof req.query.path === "string"
        ? req.query.path
        : typeof req.body === "object" && req.body && "path" in req.body
          ? String((req.body as { path?: unknown }).path ?? "/")
          : "/";

    const result = await trackVisitor(ip, path);
    res.status(200).json({
      ok: true,
      path: result.path,
      isNewVisitor: result.isNewVisitor,
      uniqueVisitors: result.uniqueVisitors,
      totalViews: result.totalViews,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to track visit",
    });
  }
}

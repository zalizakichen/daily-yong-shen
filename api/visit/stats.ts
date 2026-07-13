import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  getVisitorStats,
  isAuthorizedAdmin,
  isVisitorStatsConfigured,
} from "../_lib/visitorStats.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (!isAuthorizedAdmin(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!isVisitorStatsConfigured()) {
    res.status(503).json({
      error: "Visitor stats storage is not configured. Connect Upstash Redis on Vercel.",
    });
    return;
  }

  try {
    const path = typeof req.query.path === "string" ? req.query.path : "/";
    const stats = await getVisitorStats(path);
    res.status(200).json({
      ok: true,
      ...stats,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to load visitor stats",
    });
  }
}

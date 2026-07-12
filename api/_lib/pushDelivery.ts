import type { PushHistory } from "./pushRecordsByUser.js";

export type PushDeliverySource = "push" | "backfill" | "local";

/** 仅当服务端 Cron 已成功下发 Web Push 时，才视为今日已推送 */
export function wasPushDeliveredForDate(
  records: PushHistory,
  dateKey: string,
): boolean {
  const record = records[dateKey];
  if (!record || typeof record !== "object") return false;
  return (record as { deliveredBy?: string }).deliveredBy === "push";
}

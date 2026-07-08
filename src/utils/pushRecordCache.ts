import type { PushHistory, PushRecord } from "../data/pushHistory";

const CACHE_NAME = "daily-yong-shen-v1";
const CACHE_PATH_PREFIX = "/__push-record__/";

function cachePathForRecord(userName: string, dateKey: string): string {
  return `${CACHE_PATH_PREFIX}${encodeURIComponent(userName)}/${dateKey}`;
}

function parseCachePath(pathname: string): {
  userName: string;
  dateKey: string;
} | null {
  if (!pathname.startsWith(CACHE_PATH_PREFIX)) return null;

  const rest = pathname.slice(CACHE_PATH_PREFIX.length);
  const slashIndex = rest.indexOf("/");
  if (slashIndex === -1) return null;

  const userName = decodeURIComponent(rest.slice(0, slashIndex));
  const dateKey = rest.slice(slashIndex + 1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;

  return { userName, dateKey };
}

export async function readCachedPushRecords(
  userName: string,
): Promise<PushHistory> {
  if (!userName || !("caches" in window)) return {};

  try {
    const cache = await caches.open(CACHE_NAME);
    const requests = await cache.keys();
    const records: PushHistory = {};

    for (const request of requests) {
      const url = new URL(request.url);
      const parsed = parseCachePath(url.pathname);
      if (!parsed || parsed.userName !== userName) continue;

      const response = await cache.match(request);
      if (!response) continue;

      records[parsed.dateKey] = (await response.json()) as PushRecord;
    }

    return records;
  } catch {
    return {};
  }
}

export async function writeCachedPushRecord(
  userName: string,
  dateKey: string,
  record: PushRecord,
): Promise<void> {
  if (!userName || !("caches" in window)) return;

  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      cachePathForRecord(userName, dateKey),
      new Response(JSON.stringify(record), {
        headers: { "Content-Type": "application/json" },
      }),
    );
  } catch {
    // Ignore cache write failures.
  }
}

export function buildPushRecordCachePath(
  userName: string,
  dateKey: string,
): string {
  return cachePathForRecord(userName, dateKey);
}

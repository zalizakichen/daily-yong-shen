import { useEffect, useRef } from "react";
import type { AdviceProfile } from "../data/dailyYongShenAdvice";
import {
  tryBackfillTodayPush,
  pushRecordsForServerSync,
  type PushHistory,
  type PushRecord,
} from "../data/pushHistory";
import type { ScheduleValue } from "../data/schedule";
import { formatDateKey } from "../utils/yongShenCalendar";
import {
  readCachedPushRecords,
  writeCachedPushRecord,
} from "../utils/pushRecordCache";
import {
  fetchRemotePushRecords,
  mergePushRecords,
  syncPushSubscription,
} from "../utils/webPushSubscription";

type UseWebPushSyncOptions = {
  pushEnabledSince: string | null;
  schedule: ScheduleValue;
  userName: string;
  adviceProfile: AdviceProfile;
  pushRecords: PushHistory;
  createPushSnapshot: () => PushRecord;
  onPushRecordsSynced: (records: PushHistory, ownerUserName: string) => void;
};

function recordsChanged(a: PushHistory, b: PushHistory): boolean {
  return JSON.stringify(a) !== JSON.stringify(b);
}

/** 将订阅与预约同步到服务端，并拉取后台推送产生的用神快照 */
export function useWebPushSync({
  pushEnabledSince,
  schedule,
  userName,
  adviceProfile,
  pushRecords,
  createPushSnapshot,
  onPushRecordsSynced,
}: UseWebPushSyncOptions) {
  const pushRecordsRef = useRef(pushRecords);
  pushRecordsRef.current = pushRecords;

  const onSyncRef = useRef(onPushRecordsSynced);
  onSyncRef.current = onPushRecordsSynced;

  const createPushSnapshotRef = useRef(createPushSnapshot);
  createPushSnapshotRef.current = createPushSnapshot;

  useEffect(() => {
    if (!pushEnabledSince) return;

    let cancelled = false;
    const ownerUserName = userName;

    const applyRecords = (next: PushHistory) => {
      if (cancelled) return;
      if (!recordsChanged(pushRecordsRef.current, next)) return;
      pushRecordsRef.current = next;
      onSyncRef.current(next, ownerUserName);
    };

    const mergeAuthoritativeRecords = async () => {
      const cached = await readCachedPushRecords(ownerUserName);
      if (cancelled) return;
      if (Object.keys(cached).length > 0) {
        applyRecords(mergePushRecords(pushRecordsRef.current, cached));
      }

      const remote = await fetchRemotePushRecords(ownerUserName);
      if (cancelled) return;
      if (remote && Object.keys(remote).length > 0) {
        applyRecords(mergePushRecords(pushRecordsRef.current, remote));
      }
    };

    const runBackfillIfNeeded = async () => {
      const now = new Date();
      const nextRecords = tryBackfillTodayPush(
        schedule,
        pushEnabledSince,
        pushRecordsRef.current,
        {
          ...createPushSnapshotRef.current(),
          deliveredBy: "backfill",
        },
        now,
      );
      if (!nextRecords) return;

      const dateKey = formatDateKey(now);
      const snapshot = nextRecords[dateKey];
      if (snapshot) {
        await writeCachedPushRecord(ownerUserName, dateKey, snapshot);
      }
      if (cancelled) return;
      applyRecords(nextRecords);
    };

    const syncSubscription = async (forceRefresh = false) => {
      return syncPushSubscription({
        userName: ownerUserName,
        schedule,
        pushEnabledSince,
        profile: adviceProfile,
        pushRecords: pushRecordsForServerSync(pushRecordsRef.current),
        forceRefresh,
      });
    };

    const sync = async () => {
      await mergeAuthoritativeRecords();
      if (cancelled) return;

      let result = await syncSubscription();
      if (cancelled) return;

      if (!result.synced) {
        result = await syncSubscription(true);
        if (cancelled) return;
      }

      if (result.pushRecords) {
        applyRecords(
          mergePushRecords(pushRecordsRef.current, result.pushRecords),
        );
      }

      await runBackfillIfNeeded();
      if (cancelled) return;

      result = await syncSubscription();
      if (cancelled) return;

      if (!result.synced) {
        result = await syncSubscription(true);
        if (cancelled) return;
      }

      if (result.pushRecords) {
        applyRecords(
          mergePushRecords(pushRecordsRef.current, result.pushRecords),
        );
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "PUSH_RECORD_CACHED") return;
      const messageUserName = event.data.userName;
      if (
        typeof messageUserName === "string" &&
        messageUserName !== ownerUserName
      ) {
        return;
      }
      const dateKey = event.data.dateKey;
      const pushRecord = event.data.pushRecord as PushRecord | undefined;
      if (typeof dateKey !== "string" || !pushRecord) return;

      applyRecords(
        mergePushRecords(pushRecordsRef.current, { [dateKey]: pushRecord }),
      );
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void sync();
      }
    };

    navigator.serviceWorker?.addEventListener("message", onMessage);
    void sync();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      cancelled = true;
      navigator.serviceWorker?.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pushEnabledSince, schedule, userName, adviceProfile]);
}

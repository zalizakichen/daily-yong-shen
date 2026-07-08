export type PushHistory = Record<string, unknown>;

export type SubscriptionPushStorage = {
  userName: string;
  pushRecords?: PushHistory;
  pushRecordsByUser?: Record<string, PushHistory>;
};

/** 读取某用户的推送快照；兼容旧版扁平 pushRecords 结构 */
export function getPushRecordsForUser(
  record: SubscriptionPushStorage | null | undefined,
  userName: string,
): PushHistory {
  if (!record) return {};
  if (record.pushRecordsByUser?.[userName]) {
    return record.pushRecordsByUser[userName] ?? {};
  }
  if (
    record.pushRecords &&
    Object.keys(record.pushRecords).length > 0 &&
    record.userName === userName
  ) {
    return record.pushRecords;
  }
  return {};
}

/** 合并客户端与服务端快照；服务端已有记录优先（Cron 推送结果） */
export function mergePushRecordsForUser(
  record: SubscriptionPushStorage | null | undefined,
  userName: string,
  incoming: PushHistory | undefined,
): Record<string, PushHistory> {
  const byUser: Record<string, PushHistory> = {
    ...(record?.pushRecordsByUser ?? {}),
  };

  if (
    record?.pushRecords &&
    Object.keys(record.pushRecords).length > 0 &&
    !record.pushRecordsByUser
  ) {
    byUser[record.userName] = {
      ...(byUser[record.userName] ?? {}),
      ...record.pushRecords,
    };
  }

  const existingUser = getPushRecordsForUser(record, userName);
  byUser[userName] = {
    ...(incoming ?? {}),
    ...existingUser,
  };

  return byUser;
}

export function upsertPushRecordForUser(
  record: SubscriptionPushStorage,
  userName: string,
  dateKey: string,
  snapshot: unknown,
): Record<string, PushHistory> {
  const byUser = mergePushRecordsForUser(record, userName, {});
  byUser[userName] = {
    ...(byUser[userName] ?? {}),
    [dateKey]: snapshot,
  };
  return byUser;
}

import type { AdviceProfile } from "../data/dailyYongShenAdvice";
import type { PushHistory } from "../data/pushHistory";
import type { ScheduleValue } from "../data/schedule";
import {
  getNotificationPermission,
  registerPushServiceWorker,
  requestNotificationPermission,
} from "./pushNotifications";

type SubscribeRequestBody = {
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    expirationTime?: number | null;
  };
  userName: string;
  timezone: string;
  schedule: ScheduleValue;
  pushEnabledSince: string;
  profile: {
    userDayStem: string;
    birthday: { year: number; month: number; day: number };
    shichenId: string;
    gender: string;
    fortunateYear: number;
    season: string;
    direction: string;
    scene: string;
    leisure: string;
  };
  pushRecords?: PushHistory;
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }
  return outputArray;
}

function getUserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai";
}

function subscriptionToPayload(
  subscription: PushSubscription,
): SubscribeRequestBody["subscription"] {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error("Invalid push subscription");
  }

  return {
    endpoint: json.endpoint,
    keys: {
      p256dh: json.keys.p256dh,
      auth: json.keys.auth,
    },
    expirationTime: json.expirationTime ?? null,
  };
}

const VAPID_KEY_STORAGE = "daily-yong-shen:vapid-public-key";
const SUBSCRIPTION_REFRESH_STORAGE = "daily-yong-shen:push-sub-refreshed-at";
const SUBSCRIPTION_REFRESH_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000;

async function fetchVapidPublicKey(): Promise<string | null> {
  try {
    const response = await fetch("/api/push/vapid-public-key");
    if (!response.ok) return null;
    const data = (await response.json()) as { publicKey?: string };
    return data.publicKey ?? null;
  } catch {
    return null;
  }
}

async function isSubscriptionRegisteredOnServer(
  endpoint: string,
): Promise<boolean | null> {
  try {
    const response = await fetch(
      `/api/push/subscription-status?endpoint=${encodeURIComponent(endpoint)}`,
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { registered?: boolean };
    return data.registered === true;
  } catch {
    return null;
  }
}

function shouldProactivelyRefreshSubscription(): boolean {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_REFRESH_STORAGE);
    if (!raw) return false;
    const lastRefresh = Number(raw);
    if (!Number.isFinite(lastRefresh) || lastRefresh <= 0) return false;
    return Date.now() - lastRefresh >= SUBSCRIPTION_REFRESH_INTERVAL_MS;
  } catch {
    return false;
  }
}

function markSubscriptionRefreshed(): void {
  try {
    localStorage.setItem(SUBSCRIPTION_REFRESH_STORAGE, String(Date.now()));
  } catch {
    /* ignore */
  }
}

async function createFreshSubscription(
  registration: ServiceWorkerRegistration,
  publicKey: string,
): Promise<PushSubscription | null> {
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
  localStorage.setItem(VAPID_KEY_STORAGE, publicKey);
  markSubscriptionRefreshed();
  return subscription;
}

export async function subscribeToWebPush(options?: {
  forceRefresh?: boolean;
}): Promise<PushSubscription | null> {
  if (!("PushManager" in window)) return null;

  const permission = await requestNotificationPermission();
  if (permission !== "granted") return null;

  const registration = await registerPushServiceWorker();
  if (!registration) return null;

  const publicKey = await fetchVapidPublicKey();
  if (!publicKey) return null;

  const existing = await registration.pushManager.getSubscription();
  const storedVapidKey = localStorage.getItem(VAPID_KEY_STORAGE);
  const vapidKeyChanged = Boolean(storedVapidKey && storedVapidKey !== publicKey);
  const expired =
    existing?.expirationTime !== null &&
    existing?.expirationTime !== undefined &&
    existing.expirationTime <= Date.now();
  const registeredOnServer = existing
    ? await isSubscriptionRegisteredOnServer(existing.endpoint)
    : null;
  const needsRefresh =
    options?.forceRefresh === true ||
    vapidKeyChanged ||
    expired ||
    registeredOnServer === false ||
    (existing !== null && shouldProactivelyRefreshSubscription());

  if (existing && needsRefresh) {
    try {
      await existing.unsubscribe();
    } catch {
      /* ignore */
    }
  }

  if (existing && !needsRefresh) {
    if (!localStorage.getItem(SUBSCRIPTION_REFRESH_STORAGE)) {
      markSubscriptionRefreshed();
    }
    return existing;
  }

  return createFreshSubscription(registration, publicKey);
}

async function postPushSubscription(
  subscription: PushSubscription,
  input: {
    userName: string;
    schedule: ScheduleValue;
    pushEnabledSince: string;
    profile: AdviceProfile;
    pushRecords: PushHistory;
  },
): Promise<{ pushRecords?: PushHistory; synced: boolean }> {
  const body: SubscribeRequestBody = {
    subscription: subscriptionToPayload(subscription),
    userName: input.userName,
    timezone: getUserTimezone(),
    schedule: input.schedule,
    pushEnabledSince: input.pushEnabledSince,
    profile: {
      userDayStem: input.profile.userDayStem,
      birthday: input.profile.birthday,
      shichenId: input.profile.shichenId,
      gender: input.profile.gender,
      fortunateYear: input.profile.fortunateYear,
      season: input.profile.season,
      direction: input.profile.direction,
      scene: input.profile.scene,
      leisure: input.profile.leisure,
    },
    pushRecords: input.pushRecords,
  };

  try {
    const response = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return { synced: false };
    }

    const data = (await response.json()) as { pushRecords?: PushHistory };
    return { synced: true, pushRecords: data.pushRecords };
  } catch {
    return { synced: false };
  }
}

export async function syncPushSubscription(input: {
  userName: string;
  schedule: ScheduleValue;
  pushEnabledSince: string;
  profile: AdviceProfile;
  pushRecords: PushHistory;
  forceRefresh?: boolean;
}): Promise<{ pushRecords?: PushHistory; synced: boolean }> {
  if (!input.pushEnabledSince) {
    return { synced: false };
  }

  if (getNotificationPermission() !== "granted") {
    return { synced: false };
  }

  let subscription: PushSubscription | null = null;
  try {
    subscription = await subscribeToWebPush({
      forceRefresh: input.forceRefresh === true,
    });
  } catch {
    return { synced: false };
  }

  if (!subscription) {
    return { synced: false };
  }

  let result = await postPushSubscription(subscription, input);
  if (result.synced) {
    return result;
  }

  try {
    subscription = await subscribeToWebPush({ forceRefresh: true });
  } catch {
    return { synced: false };
  }

  if (!subscription) {
    return { synced: false };
  }

  result = await postPushSubscription(subscription, input);
  return result;
}

export async function fetchRemotePushRecords(
  userName: string,
): Promise<PushHistory | null> {
  if (!userName.trim() || !("PushManager" in window)) return null;

  const registration = await navigator.serviceWorker.ready.catch(() => null);
  if (!registration) return null;

  const subscription = await registration.pushManager.getSubscription();
  if (!subscription?.endpoint) return null;

  try {
    const url =
      `/api/push/records?endpoint=${encodeURIComponent(subscription.endpoint)}` +
      `&userName=${encodeURIComponent(userName.trim())}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as { pushRecords?: PushHistory };
    return data.pushRecords ?? null;
  } catch {
    return null;
  }
}

export function mergePushRecords(
  local: PushHistory,
  remote: PushHistory,
): PushHistory {
  return { ...local, ...remote };
}

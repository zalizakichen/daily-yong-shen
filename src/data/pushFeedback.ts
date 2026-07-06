/** 用户对某日用神建议的反馈（仅存本地） */
export type PushMood = "sad" | "neutral" | "happy";

export type PushDayFeedback = {
  mood: PushMood | null;
  note: string;
};

/** dateKey → 反馈 */
export type PushFeedbackHistory = Record<string, PushDayFeedback>;

export const PUSH_MOOD_OPTIONS: {
  value: PushMood;
  label: string;
}[] = [
  { value: "sad", label: "沮丧" },
  { value: "neutral", label: "平静" },
  { value: "happy", label: "开心" },
];

export function normalizePushFeedback(raw: unknown): PushFeedbackHistory {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const result: PushFeedbackHistory = {};
  for (const [dateKey, value] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;

    const mood = (value as PushDayFeedback).mood;
    const note =
      typeof (value as PushDayFeedback).note === "string"
        ? (value as PushDayFeedback).note
        : "";

    if (mood !== "sad" && mood !== "neutral" && mood !== "happy") {
      if (!note.trim()) continue;
      result[dateKey] = { mood: null, note: note.trim() };
      continue;
    }

    result[dateKey] = { mood, note: note.trim() };
  }

  return result;
}

export function getPushFeedback(
  history: PushFeedbackHistory,
  dateKey: string,
): PushDayFeedback {
  return history[dateKey] ?? { mood: null, note: "" };
}

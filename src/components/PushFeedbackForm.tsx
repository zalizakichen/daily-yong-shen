import { useEffect, useState } from "react";
import {
  PUSH_MOOD_OPTIONS,
  type PushDayFeedback,
  type PushMood,
} from "../data/pushFeedback";

type Props = {
  dateKey: string;
  saved: PushDayFeedback;
  onSave: (dateKey: string, feedback: PushDayFeedback) => void;
};

export default function PushFeedbackForm({ dateKey, saved, onSave }: Props) {
  const [mood, setMood] = useState<PushMood | null>(saved.mood);
  const [note, setNote] = useState(saved.note);
  const [isCollapsed, setIsCollapsed] = useState(() => Boolean(saved.mood));
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setMood(saved.mood);
    setNote(saved.note);
    setIsCollapsed(Boolean(saved.mood));
    setIsAnimating(false);
  }, [dateKey, saved.mood, saved.note]);

  const canSave = !isCollapsed && (mood !== null || note.trim().length > 0);

  const handleSave = () => {
    if (!canSave) return;
    onSave(dateKey, {
      mood,
      note: note.trim(),
    });
    setIsAnimating(true);
    setIsCollapsed(true);
  };

  const rootClassName = [
    "push-feedback",
    isCollapsed ? "is-collapsed" : "",
    isAnimating ? "is-animating" : "",
    mood ? "has-selected-mood" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName}>
      <div className="push-feedback-moods" role="group" aria-label="今日感受">
        {PUSH_MOOD_OPTIONS.map((option) => {
          const selected = mood === option.value;
          return (
            <button
              key={option.value}
              type="button"
              className={`push-feedback-mood${selected ? " is-selected" : ""}`}
              aria-label={option.label}
              aria-pressed={selected}
              disabled={isCollapsed}
              onClick={() =>
                setMood((current) =>
                  current === option.value ? null : option.value,
                )
              }
            >
              <span className="push-feedback-face" aria-hidden="true">
                {option.value === "sad" && (
                  <>
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-mouth push-feedback-mouth--sad" />
                  </>
                )}
                {option.value === "neutral" && (
                  <>
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-mouth push-feedback-mouth--neutral" />
                  </>
                )}
                {option.value === "happy" && (
                  <>
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-eye" />
                    <span className="push-feedback-mouth push-feedback-mouth--happy" />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      <label className="push-feedback-note-wrap">
        <span className="visually-hidden">补充记录</span>
        <input
          type="text"
          className="push-feedback-note"
          value={note}
          placeholder="写点什么…"
          readOnly={isCollapsed}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>

      <div className="push-feedback-actions">
        <button
          type="button"
          className="push-feedback-save"
          disabled={!canSave}
          onClick={handleSave}
        >
          保存
        </button>
      </div>
    </div>
  );
}

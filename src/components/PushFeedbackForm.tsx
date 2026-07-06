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
  const [savedHint, setSavedHint] = useState(false);

  useEffect(() => {
    setMood(saved.mood);
    setNote(saved.note);
    setSavedHint(false);
  }, [dateKey, saved.mood, saved.note]);

  const canSave = mood !== null || note.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave(dateKey, {
      mood,
      note: note.trim(),
    });
    setSavedHint(true);
    window.setTimeout(() => setSavedHint(false), 1800);
  };

  return (
    <div className="push-feedback">
      <div className="push-feedback-moods" role="group" aria-label="今日感受">
        {PUSH_MOOD_OPTIONS.map((option) => {
          const selected = mood === option.value;
          return (
            <button
              key={option.value}
              type="button"
              className={`push-feedback-mood${selected ? " is-selected" : ""}${option.value === "happy" ? " push-feedback-mood--happy" : ""}${option.value === "sad" ? " push-feedback-mood--sad" : ""}`}
              aria-label={option.label}
              aria-pressed={selected}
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
        {savedHint && (
          <span className="push-feedback-saved" aria-live="polite">
            已保存
          </span>
        )}
      </div>
    </div>
  );
}

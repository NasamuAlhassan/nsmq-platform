"use client";

import { useState } from "react";
import { KatexContent } from "@/components/katex/KatexContent";
import {
  ROUND_LABELS,
  ROUND_TYPES,
  SUBJECT_LABELS,
  SUBJECTS,
  TIME_LIMITS,
} from "@/lib/constants";
import type { Question, QuestionInput, RoundType, Subject } from "@/types/database";

interface QuestionEditorProps {
  initial?: Partial<Question>;
  onSubmit: (data: QuestionInput) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

const defaultForm: QuestionInput = {
  round_type: "fundamentals",
  subject: "biology",
  body: "",
  answer: "",
  time_limit: 30,
  clues: null,
};

export function QuestionEditor({
  initial,
  onSubmit,
  onCancel,
  submitLabel = "Save question",
}: QuestionEditorProps) {
  const [form, setForm] = useState<QuestionInput>({
    ...defaultForm,
    round_type: initial?.round_type ?? defaultForm.round_type,
    subject: initial?.subject ?? defaultForm.subject,
    body: initial?.body ?? "",
    answer: initial?.answer ?? "",
    time_limit: initial?.time_limit ?? defaultForm.time_limit,
    clues: initial?.clues ?? null,
  });
  const [cluesText, setCluesText] = useState(
    (initial?.clues ?? []).join("\n")
  );
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRiddles = form.round_type === "riddles";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const clues = isRiddles
      ? cluesText
          .split("\n")
          .map((c) => c.trim())
          .filter(Boolean)
      : null;

    try {
      await onSubmit({ ...form, clues });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Round type</span>
          <select
            value={form.round_type}
            onChange={(e) =>
              setForm({ ...form, round_type: e.target.value as RoundType })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {ROUND_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {ROUND_LABELS[rt]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Subject</span>
          <select
            value={form.subject}
            onChange={(e) =>
              setForm({ ...form, subject: e.target.value as Subject })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {SUBJECT_LABELS[s]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Time limit</span>
          <select
            value={form.time_limit}
            onChange={(e) =>
              setForm({
                ...form,
                time_limit: Number(e.target.value) as 10 | 30,
              })
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {TIME_LIMITS.map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">
          Question body (LaTeX with $...$)
        </span>
        <textarea
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          rows={5}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          placeholder="What is the formula for water? $H_2O$"
          required
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Correct answer</span>
        <input
          type="text"
          value={form.answer}
          onChange={(e) => setForm({ ...form, answer: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          required
        />
      </label>

      {isRiddles && (
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Clues (one per line)
          </span>
          <textarea
            value={cluesText}
            onChange={(e) => setCluesText(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="First clue&#10;Second clue&#10;Third clue"
          />
        </label>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Live preview</p>
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="text-sm text-nsmq-gold hover:underline"
          >
            {showPreview ? "Hide" : "Show"}
          </button>
        </div>
        {showPreview && (
          <div className="mt-3 space-y-2 text-nsmq-navy">
            <KatexContent content={form.body} className="text-lg" />
            <p className="text-sm text-slate-500">
              Answer: <KatexContent content={form.answer} />
            </p>
          </div>
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-nsmq-error">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-nsmq-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-nsmq-navy/90 disabled:opacity-50"
        >
          {saving ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
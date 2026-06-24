"use client";

import { KatexContent } from "@/components/katex/KatexContent";
import {
  ROUND_LABELS,
  ROUND_TYPES,
  SUBJECT_LABELS,
  SUBJECTS,
  TIME_LIMITS,
} from "@/lib/constants";
import type { ExtractedQuestion } from "@/lib/gemini/extract-questions";
import type { RoundType, Subject } from "@/types/database";

interface ExtractedQuestionCardProps {
  question: ExtractedQuestion;
  selected: boolean;
  onChange: (question: ExtractedQuestion) => void;
  onToggle: (selected: boolean) => void;
}

export function ExtractedQuestionCard({
  question,
  selected,
  onChange,
  onToggle,
}: ExtractedQuestionCardProps) {
  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        selected
          ? "border-nsmq-gold bg-nsmq-gold/5"
          : "border-slate-200 bg-slate-50 opacity-60"
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onToggle(e.target.checked)}
            className="rounded border-slate-300"
          />
          Include in import
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <select
          value={question.subject}
          onChange={(e) =>
            onChange({ ...question, subject: e.target.value as Subject })
          }
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {SUBJECT_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          value={question.round_type}
          onChange={(e) =>
            onChange({ ...question, round_type: e.target.value as RoundType })
          }
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {ROUND_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {ROUND_LABELS[rt]}
            </option>
          ))}
        </select>
        <select
          value={question.time_limit}
          onChange={(e) =>
            onChange({
              ...question,
              time_limit: Number(e.target.value) as 10 | 30,
            })
          }
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        >
          {TIME_LIMITS.map((t) => (
            <option key={t} value={t}>
              {t}s
            </option>
          ))}
        </select>
      </div>

      <label className="mt-3 block">
        <span className="text-xs font-medium text-slate-500">Body</span>
        <textarea
          value={question.body}
          onChange={(e) => onChange({ ...question, body: e.target.value })}
          rows={3}
          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono text-sm"
        />
      </label>

      <label className="mt-2 block">
        <span className="text-xs font-medium text-slate-500">Answer</span>
        <input
          type="text"
          value={question.answer}
          onChange={(e) => onChange({ ...question, answer: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono text-sm"
        />
      </label>

      {question.round_type === "riddles" && (
        <label className="mt-2 block">
          <span className="text-xs font-medium text-slate-500">Clues</span>
          <textarea
            value={(question.clues ?? []).join("\n")}
            onChange={(e) =>
              onChange({
                ...question,
                clues: e.target.value
                  .split("\n")
                  .map((c) => c.trim())
                  .filter(Boolean),
              })
            }
            rows={3}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
          />
        </label>
      )}

      <div className="mt-3 rounded-lg bg-white p-3 text-sm text-nsmq-navy">
        <KatexContent content={question.body} />
      </div>
    </div>
  );
}
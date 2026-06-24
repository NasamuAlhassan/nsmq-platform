"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { KatexContent } from "@/components/katex/KatexContent";
import {
  ROUND_LABELS,
  ROUND_TYPES,
  SUBJECT_LABELS,
  SUBJECTS,
} from "@/lib/constants";
import type { Question } from "@/types/database";

export function QuestionBankClient() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [roundType, setRoundType] = useState("");
  const [search, setSearch] = useState("");

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (subject) params.set("subject", subject);
    if (roundType) params.set("round_type", roundType);
    if (search) params.set("search", search);

    const res = await fetch(`/api/admin/questions?${params}`);
    const data = await res.json();
    setQuestions(data.questions ?? []);
    setLoading(false);
  }, [subject, roundType, search]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this question?")) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    loadQuestions();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
            Question Bank
          </h1>
          <p className="mt-2 text-slate-600">
            Import from PDF, edit with KaTeX preview, and filter by subject or
            round.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/questions/import"
            className="rounded-lg border border-nsmq-gold px-4 py-2 text-sm font-semibold text-nsmq-navy hover:bg-nsmq-gold/10"
          >
            Import PDF
          </Link>
          <Link
            href="/admin/questions/new"
            className="rounded-lg bg-nsmq-navy px-4 py-2 text-sm font-semibold text-white hover:bg-nsmq-navy/90"
          >
            New question
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          type="search"
          placeholder="Search question text…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All subjects</option>
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>
              {SUBJECT_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          value={roundType}
          onChange={(e) => setRoundType(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All rounds</option>
          {ROUND_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {ROUND_LABELS[rt]}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading questions…</p>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          No questions yet. Import a PDF or create one manually.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-nsmq-navy/10 px-2.5 py-0.5 text-xs font-medium text-nsmq-navy">
                      {SUBJECT_LABELS[q.subject]}
                    </span>
                    <span className="rounded-full bg-nsmq-gold/20 px-2.5 py-0.5 text-xs font-medium text-nsmq-navy">
                      {ROUND_LABELS[q.round_type]}
                    </span>
                    <span className="text-xs text-slate-400">
                      {q.time_limit}s
                    </span>
                  </div>
                  <div className="mt-2 text-nsmq-navy">
                    <KatexContent content={q.body} />
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href={`/admin/questions/${q.id}/edit`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-nsmq-error hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
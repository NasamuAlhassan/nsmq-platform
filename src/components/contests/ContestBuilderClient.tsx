"use client";

import { useCallback, useEffect, useState } from "react";
import { KatexContent } from "@/components/katex/KatexContent";
import {
  ROUND_LABELS,
  ROUND_ORDER,
  SUBJECT_LABELS,
} from "@/lib/constants";
import type { Contest, Question, RoundType } from "@/types/database";

type AssignmentRow = {
  id: string;
  contest_id: string;
  question_id: string;
  round_order: number;
  questions: Question;
};

interface ContestBuilderClientProps {
  contest: Contest;
  initialAssignments: AssignmentRow[];
}

type RoundSlots = Record<RoundType, Question[]>;

function buildSlotsFromAssignments(assignments: AssignmentRow[]): RoundSlots {
  const slots: RoundSlots = {
    fundamentals: [],
    speed_race: [],
    potd: [],
    true_false: [],
    riddles: [],
  };

  const sorted = [...assignments].sort(
    (a, b) => a.round_order - b.round_order
  );

  for (const row of sorted) {
    const q = row.questions;
    if (q && slots[q.round_type]) {
      slots[q.round_type].push(q);
    }
  }

  return slots;
}

function slotsToQuestionIds(slots: RoundSlots): Record<RoundType, string[]> {
  return ROUND_ORDER.reduce(
    (acc, round) => {
      acc[round] = slots[round].map((q) => q.id);
      return acc;
    },
    {} as Record<RoundType, string[]>
  );
}

export function ContestBuilderClient({
  contest,
  initialAssignments,
}: ContestBuilderClientProps) {
  const [activeRound, setActiveRound] = useState<RoundType>("fundamentals");
  const [slots, setSlots] = useState<RoundSlots>(() =>
    buildSlotsFromAssignments(initialAssignments)
  );
  const [pool, setPool] = useState<Question[]>([]);
  const [loadingPool, setLoadingPool] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const isEditable = contest.status === "draft";

  const loadPool = useCallback(async () => {
    setLoadingPool(true);
    const res = await fetch(
      `/api/admin/questions?round_type=${activeRound}`
    );
    const data = await res.json();
    setPool(data.questions ?? []);
    setLoadingPool(false);
  }, [activeRound]);

  useEffect(() => {
    loadPool();
  }, [loadPool]);

  const assignedIds = new Set(
    ROUND_ORDER.flatMap((r) => slots[r].map((q) => q.id))
  );

  const availablePool = pool.filter((q) => !assignedIds.has(q.id));

  function addToSlot(question: Question) {
    if (!isEditable) return;
    if (question.round_type !== activeRound) return;
    if (assignedIds.has(question.id)) return;

    setSlots((prev) => ({
      ...prev,
      [activeRound]: [...prev[activeRound], question],
    }));
  }

  function removeFromSlot(round: RoundType, questionId: string) {
    if (!isEditable) return;
    setSlots((prev) => ({
      ...prev,
      [round]: prev[round].filter((q) => q.id !== questionId),
    }));
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    if (!draggedId || !isEditable) return;

    const question = pool.find((q) => q.id === draggedId);
    if (question) addToSlot(question);
    setDraggedId(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setMessage(null);

    const res = await fetch(`/api/admin/contests/${contest.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question_ids_by_round: slotsToQuestionIds(slots),
      }),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to save");
      return;
    }

    setMessage("Contest saved");
  }

  async function handlePublish() {
    await handleSave();

    setPublishing(true);
    setError(null);

    const res = await fetch(`/api/admin/contests/${contest.id}/publish`, {
      method: "POST",
    });
    const data = await res.json();
    setPublishing(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to publish");
      return;
    }

    setMessage(
      `Published! Students can join with code ${data.contest.session_code}`
    );
    window.location.reload();
  }

  const totalQuestions = ROUND_ORDER.reduce(
    (sum, r) => sum + slots[r].length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
            {contest.title}
          </h1>
          <p className="mt-2 text-slate-600">
            Session code:{" "}
            <span className="font-mono font-semibold text-nsmq-gold">
              {contest.session_code}
            </span>
            {" · "}
            {totalQuestions} questions assigned
          </p>
        </div>

        <div className="flex gap-2">
          {(contest.status === "published" || contest.status === "active") && (
            <a
              href={`/admin/contests/${contest.id}/live`}
              className="rounded-lg bg-nsmq-success px-4 py-2 text-sm font-semibold text-white hover:bg-nsmq-success/90"
            >
              Live monitor
            </a>
          )}
        {isEditable && (
          <>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save draft"}
            </button>
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing || totalQuestions === 0}
              className="rounded-lg bg-nsmq-gold px-4 py-2 text-sm font-semibold text-nsmq-navy disabled:opacity-50"
            >
              {publishing ? "Publishing…" : "Publish contest"}
            </button>
          </>
        )}
        </div>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-nsmq-success">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-nsmq-error">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {ROUND_ORDER.map((round) => (
          <button
            key={round}
            type="button"
            onClick={() => setActiveRound(round)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeRound === round
                ? "bg-nsmq-navy text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {ROUND_LABELS[round]}
            <span className="ml-2 opacity-70">({slots[round].length})</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="min-h-[320px] rounded-xl border-2 border-dashed border-nsmq-gold/40 bg-white p-4"
        >
          <p className="text-sm font-semibold text-nsmq-navy">
            {ROUND_LABELS[activeRound]} — drop questions here
          </p>

          {slots[activeRound].length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-400">
              Drag questions from the pool, or click Add
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {slots[activeRound].map((q, index) => (
                <div
                  key={q.id}
                  className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <span className="shrink-0 font-mono text-xs text-slate-400">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex gap-2 text-xs text-slate-500">
                      <span>{SUBJECT_LABELS[q.subject]}</span>
                      <span>{q.time_limit}s</span>
                    </div>
                    <KatexContent content={q.body} className="text-sm" />
                  </div>
                  {isEditable && (
                    <button
                      type="button"
                      onClick={() => removeFromSlot(activeRound, q.id)}
                      className="shrink-0 text-xs text-nsmq-error hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-nsmq-navy">
            Question pool — {ROUND_LABELS[activeRound]}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Only questions tagged for this round appear here.
          </p>

          {loadingPool ? (
            <p className="mt-4 text-sm text-slate-400">Loading…</p>
          ) : availablePool.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No available questions. Add some in the Question Bank.
            </p>
          ) : (
            <div className="mt-4 max-h-[400px] space-y-2 overflow-y-auto">
              {availablePool.map((q) => (
                <div
                  key={q.id}
                  draggable={isEditable}
                  onDragStart={() => setDraggedId(q.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={`rounded-lg border border-slate-200 p-3 ${
                    isEditable ? "cursor-grab active:cursor-grabbing" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-500">
                        {SUBJECT_LABELS[q.subject]} · {q.time_limit}s
                      </div>
                      <KatexContent content={q.body} className="text-sm" />
                    </div>
                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => addToSlot(q)}
                        className="shrink-0 rounded bg-nsmq-navy px-2 py-1 text-xs font-medium text-white"
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {!isEditable && (
        <p className="text-sm text-slate-500">
          This contest is {contest.status} and cannot be edited.
        </p>
      )}
    </div>
  );
}
"use client";

import { ROUND_LABELS, ROUND_ORDER } from "@/lib/constants";
import type { RoundType } from "@/types/database";

type ResponseSummary = {
  question_id: string;
  is_correct: boolean | null;
  score_awarded: number | null;
  answer_given: string | null;
  questions?: { round_type: RoundType; subject: string } | { round_type: RoundType; subject: string }[];
};

interface ContestEndScreenProps {
  studentName: string;
  responses: ResponseSummary[];
}

export function ContestEndScreen({
  studentName,
  responses,
}: ContestEndScreenProps) {
  const byRound = ROUND_ORDER.map((round) => {
    const roundResponses = responses.filter((r) => {
      const q = Array.isArray(r.questions) ? r.questions[0] : r.questions;
      return q?.round_type === round;
    });

    const correct = roundResponses.filter((r) => r.is_correct === true).length;
    const scored = roundResponses.reduce(
      (sum, r) => sum + (r.score_awarded ?? 0),
      0
    );

    return {
      round,
      label: ROUND_LABELS[round],
      total: roundResponses.length,
      correct,
      scored,
      pendingMarking: round === "potd",
    };
  });

  const totalScore = byRound.reduce((sum, r) => sum + r.scored, 0);
  const scorableRounds = byRound.filter((r) => !r.pendingMarking);
  const totalCorrect = scorableRounds.reduce((sum, r) => sum + r.correct, 0);
  const totalAnswered = scorableRounds.reduce((sum, r) => sum + r.total, 0);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md text-center">
        <p className="text-sm uppercase tracking-widest text-nsmq-gold">
          Contest complete
        </p>
        <h1 className="mt-2 font-heading text-4xl font-bold">{studentName}</h1>
        <p className="mt-4 text-slate-300">Great effort. Here is your summary.</p>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 text-left">
          <div className="mb-4 border-b border-white/10 pb-4 text-center">
            <p className="text-sm text-slate-400">Scored points (so far)</p>
            <p className="font-heading text-4xl font-bold text-nsmq-gold">
              {totalScore}
            </p>
            {totalAnswered > 0 && (
              <p className="mt-1 text-sm text-slate-400">
                {totalCorrect} / {totalAnswered} correct (auto-graded rounds)
              </p>
            )}
          </div>

          <div className="space-y-3">
            {byRound.map((r) => (
              <div
                key={r.round}
                className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-3"
              >
                <span className="text-sm text-slate-300">{r.label}</span>
                <span className="text-sm font-medium text-white">
                  {r.pendingMarking
                    ? "Awaiting coach"
                    : r.total > 0
                      ? `${r.correct}/${r.total}${r.scored !== 0 ? ` · ${r.scored > 0 ? "+" : ""}${r.scored}pts` : ""}`
                      : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 text-sm text-slate-500">
          Speed Race and Problem of the Day scores may update after coach review.
        </p>
      </div>
    </main>
  );
}
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KatexContent } from "@/components/katex/KatexContent";
import { ContestEndScreen } from "@/components/contest/ContestEndScreen";
import { QuestionTimer } from "@/components/contest/QuestionTimer";
import {
  flushPendingResponses,
  queueResponse,
  type QueuedResponse,
} from "@/lib/contest/offline-queue";
import { ROUND_LABELS, SUBJECT_LABELS } from "@/lib/constants";
import type { RoundType, Subject } from "@/types/database";

type StudentQuestion = {
  id: string;
  round_type: RoundType;
  subject: Subject;
  body: string;
  time_limit: number;
  clues: string[] | null;
  round_order: number;
};

type ContestState = {
  contest: { id: string; title: string; status: string };
  questions: StudentQuestion[];
  responses: {
    question_id: string;
    is_correct: boolean | null;
    score_awarded: number | null;
    answer_given: string | null;
    clue_index?: number | null;
    questions?: { round_type: RoundType; subject: string };
  }[];
  progress: {
    currentIndex: number;
    totalQuestions: number;
    isComplete: boolean;
    currentRound: RoundType | null;
    answeredCount: number;
  };
  student: { id: string; name: string };
};

export function ContestEngine() {
  const router = useRouter();
  const [state, setState] = useState<ContestState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [clueIndex, setClueIndex] = useState(0);
  const [questionShownAt, setQuestionShownAt] = useState<number>(Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const expiredRef = useRef(false);
  const submittingRef = useRef(false);

  const loadState = useCallback(async () => {
    const res = await fetch("/api/contest/state");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to load contest");
      setLoading(false);
      return null;
    }
    setState(data);
    setLoading(false);
    return data as ContestState;
  }, []);

  const submitResponse = useCallback(
    async (payload: QueuedResponse): Promise<boolean> => {
      try {
        const res = await fetch("/api/contest/responses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: payload.questionId,
            answerGiven: payload.answerGiven,
            clueIndex: payload.clueIndex,
            questionShownAt: payload.questionShownAt,
            answeredAt: payload.answeredAt,
            idempotencyKey: payload.idempotencyKey,
          }),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    []
  );

  useEffect(() => {
    loadState().then((data) => {
      if (!data) return;
      if (data.contest.status === "published") {
        router.replace("/contest/ready");
      }
    });
  }, [loadState, router]);

  useEffect(() => {
    flushPendingResponses(submitResponse);
    const onOnline = () => flushPendingResponses(submitResponse);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [submitResponse]);

  const currentQuestion =
    state && !state.progress.isComplete
      ? state.questions[state.progress.currentIndex]
      : null;

  const currentQuestionId = currentQuestion?.id;

  useEffect(() => {
    if (currentQuestionId) {
      setAnswer("");
      setClueIndex(0);
      setTimedOut(false);
      expiredRef.current = false;
      setQuestionShownAt(Date.now());
    }
  }, [currentQuestionId]);

  async function handleSubmit(
    answerGiven: string | null,
    clueIdx: number | null = null
  ) {
    if (!state || !currentQuestion || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    const shownAt = new Date(questionShownAt).toISOString();
    const answeredAt = new Date().toISOString();
    const idempotencyKey = `${state.student.id}-${currentQuestion.id}`;

    const payload: QueuedResponse = {
      questionId: currentQuestion.id,
      answerGiven,
      clueIndex: clueIdx,
      questionShownAt: shownAt,
      answeredAt,
      idempotencyKey,
    };

    const ok = await submitResponse(payload);
    if (!ok) {
      queueResponse(payload);
    }

    submittingRef.current = false;
    setSubmitting(false);
    await loadState();
  }

  function handleExpire() {
    if (expiredRef.current || submittingRef.current || !currentQuestion) return;
    expiredRef.current = true;
    setTimedOut(true);
    handleSubmit(
      null,
      currentQuestion.round_type === "riddles" ? clueIndex : null
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-400">Loading contest…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <p className="text-nsmq-error">{error}</p>
      </main>
    );
  }

  if (!state) return null;

  if (state.contest.status === "published") {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <p className="text-slate-300">Waiting for coach to start…</p>
      </main>
    );
  }

  if (state.progress.isComplete || state.contest.status === "ended") {
    return (
      <ContestEndScreen
        studentName={state.student.name}
        responses={state.responses}
      />
    );
  }

  if (!currentQuestion) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-slate-400">No questions assigned.</p>
      </main>
    );
  }

  const roundLabel = ROUND_LABELS[currentQuestion.round_type];
  const subjectLabel = SUBJECT_LABELS[currentQuestion.subject];
  const progressLabel = `${state.progress.currentIndex + 1} / ${state.progress.totalQuestions}`;

  return (
    <main className="flex min-h-screen flex-col px-4 py-6">
      <header className="mb-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-nsmq-gold">{roundLabel}</span>
          <span className="text-slate-400">{progressLabel}</span>
        </div>
        <span className="mt-1 inline-block rounded-full bg-white/10 px-3 py-0.5 text-xs text-slate-300">
          {subjectLabel}
        </span>
        <div className="mt-4">
          <QuestionTimer
            durationSeconds={currentQuestion.time_limit}
            startedAt={questionShownAt}
            onExpire={handleExpire}
          />
        </div>
      </header>

      <div className="flex flex-1 flex-col justify-center">
        {currentQuestion.round_type === "riddles" && currentQuestion.clues ? (
          <div className="space-y-4">
            <p className="text-center text-sm text-slate-400">
              Clue {clueIndex + 1} of {currentQuestion.clues.length}
            </p>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
              <KatexContent
                content={currentQuestion.clues[clueIndex] ?? currentQuestion.body}
                className="text-xl leading-relaxed"
              />
            </div>
            {clueIndex < currentQuestion.clues.length - 1 && (
              <button
                type="button"
                disabled={timedOut || submitting}
                onClick={() => setClueIndex((i) => i + 1)}
                className="w-full rounded-xl border border-white/20 py-3 text-sm font-medium text-slate-300"
              >
                Next clue
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center">
            <KatexContent
              content={currentQuestion.body}
              className="text-xl leading-relaxed"
            />
          </div>
        )}

        {currentQuestion.round_type === "true_false" ? (
          <div className="mt-8 grid grid-cols-3 gap-3">
            {(["true", "false"] as const).map((val) => (
              <button
                key={val}
                type="button"
                disabled={timedOut || submitting}
                onClick={() => handleSubmit(val)}
                className="rounded-xl bg-nsmq-gold py-4 text-lg font-bold capitalize text-nsmq-navy disabled:opacity-50"
              >
                {val}
              </button>
            ))}
            <button
              type="button"
              disabled={timedOut || submitting}
              onClick={() => handleSubmit(null)}
              className="col-span-3 rounded-xl border border-white/20 py-3 text-sm font-medium text-slate-400"
            >
              Skip
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={timedOut || submitting}
              placeholder={
                currentQuestion.round_type === "potd"
                  ? "Type your final answer"
                  : "Your answer"
              }
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-lg text-white outline-none ring-nsmq-gold focus:ring-2 disabled:opacity-50"
              onKeyDown={(e) => {
                if (e.key === "Enter" && answer.trim()) {
                  handleSubmit(
                    answer.trim(),
                    currentQuestion.round_type === "riddles" ? clueIndex : null
                  );
                }
              }}
            />
            <button
              type="button"
              disabled={timedOut || submitting || !answer.trim()}
              onClick={() =>
                handleSubmit(
                  answer.trim(),
                  currentQuestion.round_type === "riddles" ? clueIndex : null
                )
              }
              className="w-full rounded-xl bg-nsmq-gold py-4 text-lg font-bold text-nsmq-navy disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit"}
            </button>
            {currentQuestion.round_type !== "potd" && (
              <button
                type="button"
                disabled={timedOut || submitting}
                onClick={() =>
                  handleSubmit(
                    null,
                    currentQuestion.round_type === "riddles" ? clueIndex : null
                  )
                }
                className="w-full py-2 text-sm text-slate-500"
              >
                Skip question
              </button>
            )}
          </div>
        )}

        {timedOut && (
          <p className="mt-4 text-center text-sm text-nsmq-warning">
            Time&apos;s up — moving to next question
          </p>
        )}
      </div>
    </main>
  );
}
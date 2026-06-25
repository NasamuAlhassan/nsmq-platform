"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KatexContent } from "@/components/katex/KatexContent";
import { ContestEndScreen } from "@/components/contest/ContestEndScreen";
import { QuestionTimer } from "@/components/contest/QuestionTimer";
import { RoundSplash } from "@/components/contest/RoundSplash";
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

function advanceState(
  prev: ContestState,
  answeredQuestionId: string
): ContestState {
  const answeredIds = new Set(prev.responses.map((r) => r.question_id));
  answeredIds.add(answeredQuestionId);

  const nextIndex = prev.questions.findIndex((q) => !answeredIds.has(q.id));
  const isComplete = nextIndex === -1 && prev.questions.length > 0;

  return {
    ...prev,
    responses: [
      ...prev.responses,
      {
        question_id: answeredQuestionId,
        answer_given: null,
        is_correct: null,
        score_awarded: null,
      },
    ],
    progress: {
      ...prev.progress,
      currentIndex: isComplete ? prev.questions.length : nextIndex,
      isComplete,
      currentRound: isComplete
        ? null
        : prev.questions[nextIndex]?.round_type ?? null,
      answeredCount: answeredIds.size,
    },
  };
}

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
  const [roundSplash, setRoundSplash] = useState<RoundType | null>(null);

  const expiredRef = useRef(false);
  const submittingRef = useRef(false);
  const lastRoundRef = useRef<RoundType | null>(null);

  const loadState = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const res = await fetch("/api/contest/state", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to load contest");
      if (!silent) setLoading(false);
      return null;
    }
    setState(data);
    if (!silent) setLoading(false);
    return data as ContestState;
  }, []);

  const submitResponse = useCallback(async (payload: QueuedResponse) => {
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
  }, []);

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
    if (!currentQuestion) return;

    setAnswer("");
    setClueIndex(0);
    setTimedOut(false);
    expiredRef.current = false;

    const prevRound = lastRoundRef.current;
    const isNewRound = Boolean(prevRound && prevRound !== currentQuestion.round_type);
    lastRoundRef.current = currentQuestion.round_type;

    if (isNewRound) {
      // Show the round splash, and don't start the question timer until the
      // splash clears — otherwise the student silently loses ~1.6s of a round
      // that may only allow 10s total.
      setRoundSplash(currentQuestion.round_type);
      const timer = setTimeout(() => {
        setRoundSplash(null);
        setQuestionShownAt(Date.now());
      }, 1600);
      return () => clearTimeout(timer);
    }

    setQuestionShownAt(Date.now());
  }, [currentQuestionId, currentQuestion]);

  const handleSubmit = useCallback(
    async (answerGiven: string | null, clueIdx: number | null = null) => {
      if (!state || !currentQuestion || submittingRef.current) return;

      submittingRef.current = true;
      setSubmitting(true);

      const questionId = currentQuestion.id;
      const shownAt = new Date(questionShownAt).toISOString();
      const answeredAt = new Date().toISOString();
      const idempotencyKey = `${state.student.id}-${questionId}`;

      const payload: QueuedResponse = {
        questionId,
        answerGiven,
        clueIndex: clueIdx,
        questionShownAt: shownAt,
        answeredAt,
        idempotencyKey,
      };

      setState((prev) => (prev ? advanceState(prev, questionId) : prev));

      const ok = await submitResponse(payload);
      if (!ok) {
        queueResponse(payload);
      }

      submittingRef.current = false;
      setSubmitting(false);
      void loadState(true);
    },
    [state, currentQuestion, questionShownAt, submitResponse, loadState]
  );

  const handleExpire = useCallback(() => {
    if (expiredRef.current || submittingRef.current || !currentQuestion) return;
    expiredRef.current = true;
    setTimedOut(true);
    void handleSubmit(
      null,
      currentQuestion.round_type === "riddles" ? clueIndex : null
    );
  }, [currentQuestion, clueIndex, handleSubmit]);

  if (loading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center px-6">
        <p className="text-slate-400">Loading contest…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center px-6">
        <p className="text-center text-nsmq-error">{error}</p>
      </main>
    );
  }

  if (!state) return null;

  if (state.contest.status === "published") {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center px-6">
        <p className="text-center text-slate-300">Waiting for coach to start…</p>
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

  if (roundSplash) {
    return <RoundSplash round={roundSplash} />;
  }

  if (!currentQuestion) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center px-6">
        <p className="text-slate-400">No questions assigned.</p>
      </main>
    );
  }

  const roundLabel = ROUND_LABELS[currentQuestion.round_type];
  const subjectLabel = SUBJECT_LABELS[currentQuestion.subject];
  const progressLabel = `${state.progress.currentIndex + 1} / ${state.progress.totalQuestions}`;

  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col px-4 pb-safe pt-4 sm:px-6">
      <header className="mb-4 shrink-0">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-nsmq-gold">{roundLabel}</span>
          <span className="text-slate-400">{progressLabel}</span>
        </div>
        <span className="mt-2 inline-block rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
          {subjectLabel}
        </span>
        <div className="mt-3">
          <QuestionTimer
            durationSeconds={currentQuestion.time_limit}
            startedAt={questionShownAt}
            onExpire={handleExpire}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
        {currentQuestion.round_type === "riddles" && currentQuestion.clues ? (
          <div className="space-y-3">
            <p className="text-center text-sm text-slate-400">
              Clue {clueIndex + 1} of {currentQuestion.clues.length}
            </p>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
              <KatexContent
                content={currentQuestion.clues[clueIndex] ?? currentQuestion.body}
                className="text-base leading-relaxed sm:text-lg"
              />
            </div>
            {clueIndex < currentQuestion.clues.length - 1 && (
              <button
                type="button"
                disabled={timedOut || submitting}
                onClick={() => setClueIndex((i) => i + 1)}
                className="min-h-12 w-full rounded-xl border border-white/20 py-3 text-sm font-medium text-slate-300 active:bg-white/5"
              >
                Next clue
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-6">
            <KatexContent
              content={currentQuestion.body}
              className="text-base leading-relaxed sm:text-lg"
            />
          </div>
        )}

        {currentQuestion.round_type === "true_false" ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {(["true", "false"] as const).map((val) => (
              <button
                key={val}
                type="button"
                disabled={timedOut || submitting}
                onClick={() => void handleSubmit(val)}
                className="min-h-14 rounded-xl bg-nsmq-gold text-lg font-bold capitalize text-nsmq-navy active:scale-[0.98] disabled:opacity-50"
              >
                {val}
              </button>
            ))}
            <button
              type="button"
              disabled={timedOut || submitting}
              onClick={() => void handleSubmit(null)}
              className="col-span-2 min-h-12 rounded-xl border border-white/20 text-sm font-medium text-slate-400"
            >
              Skip
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <input
              type="text"
              inputMode="text"
              enterKeyHint="send"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={timedOut || submitting}
              placeholder={
                currentQuestion.round_type === "potd"
                  ? "Final answer"
                  : "Your answer"
              }
              className="input-field-dark min-h-14 text-base"
              onKeyDown={(e) => {
                if (e.key === "Enter" && answer.trim() && !submitting) {
                  void handleSubmit(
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
                void handleSubmit(
                  answer.trim(),
                  currentQuestion.round_type === "riddles" ? clueIndex : null
                )
              }
              className="btn-gold min-h-14 w-full text-base font-bold active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Submit"}
            </button>
            {currentQuestion.round_type !== "potd" && (
              <button
                type="button"
                disabled={timedOut || submitting}
                onClick={() =>
                  void handleSubmit(
                    null,
                    currentQuestion.round_type === "riddles" ? clueIndex : null
                  )
                }
                className="min-h-11 w-full text-sm text-slate-500"
              >
                Skip question
              </button>
            )}
          </div>
        )}

        {timedOut && (
          <p className="mt-3 text-center text-sm text-nsmq-warning">
            Time&apos;s up — moving on
          </p>
        )}
      </div>
    </main>
  );
}
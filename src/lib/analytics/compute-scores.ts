import { checkAnswer } from "@/lib/contest/scoring";
import type { Question, RoundType, Subject } from "@/types/database";

export type RawResponse = {
  id: string;
  contest_id: string;
  student_id: string;
  question_id: string;
  answer_given: string | null;
  is_correct: boolean | null;
  score_awarded: number | null;
  clue_index: number | null;
  answered_at: string | null;
  response_time_ms: number | null;
  questions: Question | Question[] | null;
};

function unwrapQuestion(raw: Question | Question[] | null): Question | null {
  return Array.isArray(raw) ? raw[0] ?? null : raw;
}

export function computeSpeedRacePoints(
  responses: RawResponse[]
): Map<string, number> {
  const scores = new Map<string, number>();
  const byQuestion = new Map<string, RawResponse[]>();

  for (const r of responses) {
    const q = unwrapQuestion(r.questions);
    if (q?.round_type !== "speed_race") continue;
    const list = byQuestion.get(r.question_id) ?? [];
    list.push(r);
    byQuestion.set(r.question_id, list);
  }

  for (const questionResponses of Array.from(byQuestion.values())) {
    const sorted = [...questionResponses].sort((a, b) => {
      const ta = a.answered_at ? new Date(a.answered_at).getTime() : Infinity;
      const tb = b.answered_at ? new Date(b.answered_at).getTime() : Infinity;
      return ta - tb;
    });

    let correctRank = 0;
    for (const r of sorted) {
      const skipped = !r.answer_given;
      const q = unwrapQuestion(r.questions);
      const isCorrect =
        r.is_correct ??
        (q && !skipped
          ? checkAnswer(
              r.answer_given,
              q.answer,
              q.accepted_answers as string[] | null
            )
          : false);

      let points = 0;
      if (skipped) {
        points = 0;
      } else if (!isCorrect) {
        points = -1;
      } else {
        correctRank++;
        if (correctRank === 1) points = 3;
        else if (correctRank === 2) points = 2;
        else if (correctRank === 3) points = 1;
        else points = 0;
      }

      scores.set(r.id, points);
    }
  }

  return scores;
}

export function aggregateStudentScores(
  responses: RawResponse[],
  speedRaceScores: Map<string, number>,
  potdMarks: Map<string, number>
): Map<string, number> {
  const totals = new Map<string, number>();

  for (const r of responses) {
    const q = unwrapQuestion(r.questions);
    if (!q) continue;

    let points = 0;
    if (q.round_type === "speed_race") {
      points = speedRaceScores.get(r.id) ?? r.score_awarded ?? 0;
    } else if (q.round_type === "potd") {
      points = potdMarks.get(r.id) ?? r.score_awarded ?? 0;
    } else {
      points = r.score_awarded ?? 0;
    }

    totals.set(r.student_id, (totals.get(r.student_id) ?? 0) + points);
  }

  return totals;
}

export function initSubjectStats(): Record<Subject, { correct: number; total: number }> {
  return {
    biology: { correct: 0, total: 0 },
    chemistry: { correct: 0, total: 0 },
    physics: { correct: 0, total: 0 },
    maths: { correct: 0, total: 0 },
  };
}

export function initRoundStats(): Record<
  RoundType,
  { correct: number; total: number; score: number }
> {
  return {
    fundamentals: { correct: 0, total: 0, score: 0 },
    speed_race: { correct: 0, total: 0, score: 0 },
    potd: { correct: 0, total: 0, score: 0 },
    true_false: { correct: 0, total: 0, score: 0 },
    riddles: { correct: 0, total: 0, score: 0 },
  };
}
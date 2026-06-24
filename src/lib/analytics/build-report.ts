import {
  aggregateStudentScores,
  computeSpeedRacePoints,
  initRoundStats,
  initSubjectStats,
  type RawResponse,
} from "@/lib/analytics/compute-scores";
import type {
  ClueDistribution,
  ContestAnalytics,
  SpeedRaceQuestion,
  StudentAnalytics,
} from "@/lib/analytics/types";
import type { Question, RoundType, Subject } from "@/types/database";

function unwrapQuestion(raw: Question | Question[] | null): Question | null {
  return Array.isArray(raw) ? raw[0] ?? null : raw;
}

type StudentRow = { id: string; name: string };

export function buildContestAnalytics(
  contest: {
    id: string;
    title: string;
    session_code: string;
    status: string;
    ended_at: string | null;
  },
  students: StudentRow[],
  responses: RawResponse[],
  potdMarksByResponse: Map<string, number>,
  finalScores: Map<string, number | null>
): ContestAnalytics {
  const speedRaceScores = computeSpeedRacePoints(responses);
  const studentTotals = aggregateStudentScores(
    responses,
    speedRaceScores,
    potdMarksByResponse
  );

  const studentAnalytics: StudentAnalytics[] = students.map((student) => {
    const studentResponses = responses.filter(
      (r) => r.student_id === student.id
    );
    const subjects = initSubjectStats();
    const rounds = initRoundStats();

    let graded = 0;
    let correct = 0;
    let totalResponseTime = 0;
    let responseTimeCount = 0;

    for (const r of studentResponses) {
      const q = unwrapQuestion(r.questions);
      if (!q) continue;

      const subject = q.subject as Subject;
      const round = q.round_type as RoundType;
      const isCorrect = r.is_correct === true;

      if (r.answer_given !== null) {
        subjects[subject].total++;
        rounds[round].total++;
        graded++;

        if (isCorrect) {
          subjects[subject].correct++;
          rounds[round].correct++;
          correct++;
        }
      }

      let score = 0;
      if (round === "speed_race") {
        score = speedRaceScores.get(r.id) ?? 0;
      } else if (round === "potd") {
        score = potdMarksByResponse.get(r.id) ?? 0;
      } else {
        score = r.score_awarded ?? 0;
      }
      rounds[round].score += score;

      if (r.response_time_ms != null) {
        totalResponseTime += r.response_time_ms;
        responseTimeCount++;
      }
    }

    const subjectsWithAccuracy = Object.fromEntries(
      Object.entries(subjects).map(([k, v]) => [
        k,
        {
          ...v,
          accuracy: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
        },
      ])
    ) as StudentAnalytics["subjects"];

    return {
      studentId: student.id,
      name: student.name,
      accuracyPercent:
        graded > 0 ? Math.round((correct / graded) * 100) : 0,
      avgResponseTimeMs:
        responseTimeCount > 0
          ? Math.round(totalResponseTime / responseTimeCount)
          : 0,
      totalScore: studentTotals.get(student.id) ?? 0,
      finalScore: finalScores.get(student.id) ?? null,
      subjects: subjectsWithAccuracy,
      rounds,
    };
  });

  const speedRace = buildSpeedRaceLeaderboard(responses, speedRaceScores, students);
  const riddlesClues = buildRiddlesClueDistribution(responses);

  return {
    contestId: contest.id,
    contestTitle: contest.title,
    sessionCode: contest.session_code,
    status: contest.status,
    students: studentAnalytics.sort((a, b) => b.totalScore - a.totalScore),
    speedRace,
    riddlesClues,
    computedAt: contest.ended_at,
  };
}

function buildSpeedRaceLeaderboard(
  responses: RawResponse[],
  speedRaceScores: Map<string, number>,
  students: StudentRow[]
): SpeedRaceQuestion[] {
  const nameById = new Map(students.map((s) => [s.id, s.name]));
  const byQuestion = new Map<string, RawResponse[]>();

  for (const r of responses) {
    const q = unwrapQuestion(r.questions);
    if (q?.round_type !== "speed_race") continue;
    const list = byQuestion.get(r.question_id) ?? [];
    list.push(r);
    byQuestion.set(r.question_id, list);
  }

  return Array.from(byQuestion.entries()).map(([questionId, rows]) => {
    const body = unwrapQuestion(rows[0]?.questions ?? null)?.body ?? "";
    const sorted = [...rows].sort((a, b) => {
      const ta = a.answered_at ? new Date(a.answered_at).getTime() : Infinity;
      const tb = b.answered_at ? new Date(b.answered_at).getTime() : Infinity;
      return ta - tb;
    });

    return {
      questionId,
      body: body.slice(0, 80) + (body.length > 80 ? "…" : ""),
      rankings: sorted.map((r, i) => ({
        studentId: r.student_id,
        studentName: nameById.get(r.student_id) ?? "Unknown",
        rank: i + 1,
        points: speedRaceScores.get(r.id) ?? 0,
        answeredAt: r.answered_at,
        isCorrect: r.is_correct === true,
      })),
    };
  });
}

function buildRiddlesClueDistribution(
  responses: RawResponse[]
): ClueDistribution[] {
  const counts = new Map<number, number>();

  for (const r of responses) {
    const q = unwrapQuestion(r.questions);
    if (q?.round_type !== "riddles" || r.is_correct !== true) continue;
    const idx = r.clue_index ?? 0;
    counts.set(idx, (counts.get(idx) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([a], [b]) => a - b)
    .map(([clueIndex, count]) => ({
      clueIndex,
      label: `Clue ${clueIndex + 1}`,
      count,
    }));
}

export function analyticsToCsv(data: ContestAnalytics): string {
  const headers = [
    "Student",
    "Total Score",
    "Accuracy %",
    "Avg Response (ms)",
    "Biology Acc%",
    "Chemistry Acc%",
    "Physics Acc%",
    "Maths Acc%",
    "Fundamentals",
    "Speed Race",
    "POTD",
    "True/False",
    "Riddles",
  ];

  const rows = data.students.map((s) => [
    s.name,
    s.totalScore,
    s.accuracyPercent,
    s.avgResponseTimeMs,
    s.subjects.biology.accuracy,
    s.subjects.chemistry.accuracy,
    s.subjects.physics.accuracy,
    s.subjects.maths.accuracy,
    s.rounds.fundamentals.score,
    s.rounds.speed_race.score,
    s.rounds.potd.score,
    s.rounds.true_false.score,
    s.rounds.riddles.score,
  ]);

  return [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}
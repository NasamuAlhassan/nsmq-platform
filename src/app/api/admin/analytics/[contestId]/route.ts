import { NextResponse } from "next/server";
import { buildContestAnalytics } from "@/lib/analytics/build-report";
import {
  aggregateStudentScores,
  computeSpeedRacePoints,
  type RawResponse,
} from "@/lib/analytics/compute-scores";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ contestId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { contestId } = await context.params;
  const supabase = createServiceClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("id, title, session_code, status, ended_at")
    .eq("id", contestId)
    .single();

  if (!contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  const { data: studentRows } = await supabase
    .from("contest_students")
    .select("student_id, final_score, users(id, name)")
    .eq("contest_id", contestId);

  const students =
    studentRows?.map((row) => {
      const user = Array.isArray(row.users) ? row.users[0] : row.users;
      return {
        id: row.student_id,
        name: (user as { name: string } | null)?.name ?? "Unknown",
      };
    }) ?? [];

  const { data: responses } = await supabase
    .from("responses")
    .select(
      "id, contest_id, student_id, question_id, answer_given, is_correct, score_awarded, clue_index, answered_at, response_time_ms, questions(*)"
    )
    .eq("contest_id", contestId);

  const { data: potdRows } = await supabase
    .from("potd_marks")
    .select("response_id, marks, responses!inner(contest_id)")
    .eq("responses.contest_id", contestId);

  const potdMarksByResponse = new Map<string, number>();
  for (const row of potdRows ?? []) {
    potdMarksByResponse.set(row.response_id, row.marks);
  }

  const finalScores = new Map<string, number | null>();
  for (const row of studentRows ?? []) {
    finalScores.set(row.student_id, row.final_score);
  }

  const analytics = buildContestAnalytics(
    contest,
    students,
    (responses ?? []) as RawResponse[],
    potdMarksByResponse,
    finalScores
  );

  return NextResponse.json({ analytics });
}

export async function POST(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { contestId } = await context.params;
  const supabase = createServiceClient();

  const { data: responses } = await supabase
    .from("responses")
    .select(
      "id, contest_id, student_id, question_id, answer_given, is_correct, score_awarded, clue_index, answered_at, response_time_ms, questions(*)"
    )
    .eq("contest_id", contestId);

  const speedRaceScores = computeSpeedRacePoints(
    (responses ?? []) as RawResponse[]
  );

  await Promise.all(
    Array.from(speedRaceScores.entries()).map(([responseId, points]) =>
      supabase
        .from("responses")
        .update({ score_awarded: points })
        .eq("id", responseId)
    )
  );

  const { data: potdRows } = await supabase
    .from("potd_marks")
    .select("response_id, marks, responses!inner(contest_id)")
    .eq("responses.contest_id", contestId);

  const potdMarks = new Map<string, number>();
  for (const row of potdRows ?? []) {
    potdMarks.set(row.response_id, row.marks);
  }

  const totals = aggregateStudentScores(
    (responses ?? []) as RawResponse[],
    speedRaceScores,
    potdMarks
  );

  await Promise.all(
    Array.from(totals.entries()).map(([studentId, total]) =>
      supabase
        .from("contest_students")
        .update({ final_score: total })
        .eq("contest_id", contestId)
        .eq("student_id", studentId)
    )
  );

  return NextResponse.json({
    ok: true,
    studentsUpdated: totals.size,
    speedRaceUpdated: speedRaceScores.size,
  });
}
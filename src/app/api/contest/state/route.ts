import { NextResponse } from "next/server";
import { potdTimeLimitSeconds } from "@/lib/contest/scoring";
import { createServiceClient } from "@/lib/supabase/server";
import { requireStudentSession } from "@/lib/student-auth";
import type { Question, RoundType } from "@/types/database";

type ContestQuestionRow = {
  round_order: number;
  question_id: string;
  questions: Question | Question[] | null;
};

function unwrapQuestion(row: ContestQuestionRow) {
  const q = Array.isArray(row.questions) ? row.questions[0] : row.questions;
  if (!q) return null;
  return {
    id: q.id,
    round_type: q.round_type,
    subject: q.subject,
    body: q.body,
    time_limit:
      q.round_type === "potd" ? potdTimeLimitSeconds() : q.time_limit,
    clues: q.clues as string[] | null,
    round_order: row.round_order,
  };
}

export async function GET() {
  const session = await requireStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  const { data: contest, error: contestError } = await supabase
    .from("contests")
    .select("id, title, status, session_code, started_at, ended_at")
    .eq("id", session.contestId)
    .single();

  if (contestError || !contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  if (contest.status === "ended") {
    const { data: responses } = await supabase
      .from("responses")
      .select(
        "question_id, answer_given, is_correct, score_awarded, clue_index, questions(round_type, subject)"
      )
      .eq("contest_id", session.contestId)
      .eq("student_id", session.studentId);

    return NextResponse.json({
      contest,
      questions: [],
      responses: responses ?? [],
      progress: { currentIndex: 0, totalQuestions: 0, isComplete: true },
    });
  }

  const { data: rows, error: questionsError } = await supabase
    .from("contest_questions")
    .select("round_order, question_id, questions(*)")
    .eq("contest_id", session.contestId)
    .order("round_order", { ascending: true });

  if (questionsError) {
    return NextResponse.json({ error: questionsError.message }, { status: 500 });
  }

  const questions = (rows as ContestQuestionRow[] | null)
    ?.map(unwrapQuestion)
    .filter((q): q is NonNullable<typeof q> => q !== null) ?? [];

  const { data: responses } = await supabase
    .from("responses")
    .select("question_id, answer_given, is_correct, score_awarded, clue_index")
    .eq("contest_id", session.contestId)
    .eq("student_id", session.studentId);

  const answeredIds = new Set((responses ?? []).map((r) => r.question_id));
  const currentIndex = questions.findIndex((q) => !answeredIds.has(q.id));
  const isComplete =
    questions.length > 0 &&
    (currentIndex === -1 || contest.status === "ended");

  if (isComplete && contest.status === "active") {
    await supabase
      .from("contest_students")
      .update({ status: "completed" })
      .eq("id", session.contestStudentId);
  }

  const currentRound: RoundType | null =
    currentIndex >= 0 ? questions[currentIndex]?.round_type ?? null : null;

  return NextResponse.json({
    contest,
    questions,
    responses: responses ?? [],
    progress: {
      currentIndex: currentIndex === -1 ? questions.length : currentIndex,
      totalQuestions: questions.length,
      isComplete,
      currentRound,
      answeredCount: answeredIds.size,
    },
    student: {
      id: session.studentId,
      name: session.studentName,
    },
  });
}
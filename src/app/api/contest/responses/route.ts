import { NextResponse } from "next/server";
import {
  checkAnswer,
  scoreRiddle,
  scoreTrueFalse,
} from "@/lib/contest/scoring";
import { createServiceClient } from "@/lib/supabase/server";
import { requireStudentSession } from "@/lib/student-auth";
import type { Question, RoundType } from "@/types/database";

type SubmitBody = {
  questionId: string;
  answerGiven?: string | null;
  clueIndex?: number | null;
  questionShownAt: string;
  answeredAt: string;
  idempotencyKey?: string;
};

export async function POST(request: Request) {
  const session = await requireStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as SubmitBody;

  if (!body.questionId || !body.questionShownAt || !body.answeredAt) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  const supabase = createServiceClient();

  const { data: contest } = await supabase
    .from("contests")
    .select("status")
    .eq("id", session.contestId)
    .single();

  if (!contest || contest.status !== "active") {
    return NextResponse.json(
      { error: "Contest is not active" },
      { status: 403 }
    );
  }

  const { data: assignment } = await supabase
    .from("contest_questions")
    .select("question_id, questions(*)")
    .eq("contest_id", session.contestId)
    .eq("question_id", body.questionId)
    .maybeSingle();

  const raw = assignment?.questions;
  const question = (
    Array.isArray(raw) ? raw[0] : raw
  ) as Question | null | undefined;

  if (!question) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const idempotencyKey =
    body.idempotencyKey ?? `${session.studentId}-${body.questionId}`;

  const { data: existing } = await supabase
    .from("responses")
    .select("id")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const skipped = body.answerGiven === null || body.answerGiven === "";
  const roundType = question.round_type as RoundType;
  const clueIndex = body.clueIndex ?? null;

  let isCorrect: boolean | null = null;
  let scoreAwarded: number | null = null;

  if (roundType === "potd") {
    isCorrect = null;
    scoreAwarded = null;
  } else if (roundType === "true_false") {
    isCorrect = skipped
      ? false
      : checkAnswer(body.answerGiven ?? "", question.answer);
    scoreAwarded = scoreTrueFalse(isCorrect, skipped);
  } else if (roundType === "riddles") {
    isCorrect = skipped
      ? false
      : checkAnswer(
          body.answerGiven ?? "",
          question.answer,
          question.accepted_answers as string[] | null
        );
    scoreAwarded = scoreRiddle(isCorrect, clueIndex ?? 0);
  } else {
    isCorrect = skipped
      ? false
      : checkAnswer(
          body.answerGiven ?? "",
          question.answer,
          question.accepted_answers as string[] | null
        );
    scoreAwarded = null;
  }

  const { error } = await supabase.from("responses").insert({
    contest_id: session.contestId,
    student_id: session.studentId,
    question_id: body.questionId,
    answer_given: skipped ? null : body.answerGiven,
    is_correct: isCorrect,
    score_awarded: scoreAwarded,
    clue_index: roundType === "riddles" ? clueIndex : null,
    idempotency_key: idempotencyKey,
    question_shown_at: body.questionShownAt,
    answered_at: body.answeredAt,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from("contest_students")
    .update({ status: "active" })
    .eq("id", session.contestStudentId);

  return NextResponse.json({
    ok: true,
    isCorrect,
    scoreAwarded,
  });
}
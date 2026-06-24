import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import type { QuestionInput } from "@/types/database";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { questions } = (await request.json()) as { questions: QuestionInput[] };

  if (!Array.isArray(questions) || questions.length === 0) {
    return NextResponse.json(
      { error: "At least one question is required" },
      { status: 400 }
    );
  }

  const rows = questions
    .filter((q) => q.body?.trim() && q.answer?.trim())
    .map((q) => ({
      round_type: q.round_type,
      subject: q.subject,
      body: q.body.trim(),
      answer: q.answer.trim(),
      time_limit: q.time_limit,
      clues: q.clues ?? null,
      accepted_answers: q.accepted_answers ?? null,
      image_url: q.image_url ?? null,
      created_by: admin.user.id,
    }));

  if (rows.length === 0) {
    return NextResponse.json(
      { error: "No valid questions to save" },
      { status: 400 }
    );
  }

  const { data, error } = await admin.supabase
    .from("questions")
    .insert(rows)
    .select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ questions: data, count: data.length }, { status: 201 });
}
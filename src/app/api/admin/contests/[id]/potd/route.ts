import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase/server";
import type { Question } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createServiceClient();

  const { data: responses } = await supabase
    .from("responses")
    .select(
      "id, student_id, answer_given, score_awarded, users(name), questions(body, round_type)"
    )
    .eq("contest_id", id);

  const potdResponses = (responses ?? [])
    .filter((r) => {
      const q = Array.isArray(r.questions) ? r.questions[0] : r.questions;
      return (q as Question | null)?.round_type === "potd";
    })
    .map((r) => {
      const user = Array.isArray(r.users) ? r.users[0] : r.users;
      const q = Array.isArray(r.questions) ? r.questions[0] : r.questions;
      return {
        responseId: r.id,
        studentId: r.student_id,
        studentName: (user as { name: string } | null)?.name ?? "Unknown",
        answerGiven: r.answer_given,
        currentMarks: r.score_awarded,
        questionBody: (q as Question | null)?.body ?? "",
      };
    });

  const { data: marks } = await supabase
    .from("potd_marks")
    .select("response_id, marks, notes")
    .in(
      "response_id",
      potdResponses.map((r) => r.responseId)
    );

  const marksByResponse = new Map(
    (marks ?? []).map((m) => [m.response_id, m])
  );

  return NextResponse.json({
    responses: potdResponses.map((r) => ({
      ...r,
      marks: marksByResponse.get(r.responseId)?.marks ?? null,
      notes: marksByResponse.get(r.responseId)?.notes ?? null,
    })),
  });
}

export async function POST(request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    marks: { responseId: string; marks: number; notes?: string }[];
  };

  if (!Array.isArray(body.marks)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const supabase = createServiceClient();

  for (const entry of body.marks) {
    if (entry.marks < 0 || entry.marks > 10) {
      return NextResponse.json(
        { error: "Marks must be between 0 and 10" },
        { status: 400 }
      );
    }

    const { data: response } = await supabase
      .from("responses")
      .select("id")
      .eq("id", entry.responseId)
      .eq("contest_id", id)
      .single();

    if (!response) continue;

    await supabase.from("potd_marks").upsert(
      {
        response_id: entry.responseId,
        marks: entry.marks,
        notes: entry.notes ?? null,
        marked_by: admin.user.id,
      },
      { onConflict: "response_id" }
    );

    await supabase
      .from("responses")
      .update({ score_awarded: entry.marks })
      .eq("id", entry.responseId);
  }

  return NextResponse.json({ ok: true, count: body.marks.length });
}
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { ROUND_ORDER } from "@/lib/constants";
import type { RoundType } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: contest, error: contestError } = await admin.supabase
    .from("contests")
    .select("*")
    .eq("id", id)
    .single();

  if (contestError) {
    return NextResponse.json({ error: contestError.message }, { status: 404 });
  }

  const { data: assignments, error: assignError } = await admin.supabase
    .from("contest_questions")
    .select("id, contest_id, question_id, round_order, questions(*)")
    .eq("contest_id", id)
    .order("round_order", { ascending: true });

  if (assignError) {
    return NextResponse.json({ error: assignError.message }, { status: 500 });
  }

  return NextResponse.json({ contest, assignments });
}

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    title?: string;
    question_ids_by_round?: Record<RoundType, string[]>;
  };

  if (body.title !== undefined) {
    const { error } = await admin.supabase
      .from("contests")
      .update({ title: body.title.trim() })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (body.question_ids_by_round) {
    const { data: contest } = await admin.supabase
      .from("contests")
      .select("status")
      .eq("id", id)
      .single();

    if (contest?.status !== "draft") {
      return NextResponse.json(
        { error: "Only draft contests can be edited" },
        { status: 400 }
      );
    }

    const orderedIds: string[] = [];
    for (const round of ROUND_ORDER) {
      const ids = body.question_ids_by_round[round] ?? [];
      orderedIds.push(...ids);
    }

    const { error: deleteError } = await admin.supabase
      .from("contest_questions")
      .delete()
      .eq("contest_id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    if (orderedIds.length > 0) {
      const rows = orderedIds.map((questionId, index) => ({
        contest_id: id,
        question_id: questionId,
        round_order: index + 1,
      }));

      const { error: insertError } = await admin.supabase
        .from("contest_questions")
        .insert(rows);

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
    }
  }

  const { data: contest } = await admin.supabase
    .from("contests")
    .select("*")
    .eq("id", id)
    .single();

  const { data: assignments } = await admin.supabase
    .from("contest_questions")
    .select("id, contest_id, question_id, round_order, questions(*)")
    .eq("contest_id", id)
    .order("round_order", { ascending: true });

  return NextResponse.json({ contest, assignments });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: contest } = await admin.supabase
    .from("contests")
    .select("status")
    .eq("id", id)
    .single();

  if (contest?.status === "active") {
    return NextResponse.json(
      { error: "Cannot delete an active contest" },
      { status: 400 }
    );
  }

  const { error } = await admin.supabase.from("contests").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import type { QuestionInput } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { data, error } = await admin.supabase
    .from("questions")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({ question: data });
}

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Partial<QuestionInput>;

  const updates: Record<string, unknown> = {};
  if (body.round_type) updates.round_type = body.round_type;
  if (body.subject) updates.subject = body.subject;
  if (body.body !== undefined) updates.body = body.body.trim();
  if (body.answer !== undefined) updates.answer = body.answer.trim();
  if (body.time_limit) updates.time_limit = body.time_limit;
  if (body.clues !== undefined) updates.clues = body.clues;
  if (body.accepted_answers !== undefined) {
    updates.accepted_answers = body.accepted_answers;
  }
  if (body.image_url !== undefined) updates.image_url = body.image_url;

  const { data, error } = await admin.supabase
    .from("questions")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ question: data });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { error } = await admin.supabase.from("questions").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
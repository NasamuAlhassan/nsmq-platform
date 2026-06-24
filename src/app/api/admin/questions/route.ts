import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import type { QuestionInput } from "@/types/database";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject");
  const roundType = searchParams.get("round_type");
  const search = searchParams.get("search");

  let query = admin.supabase
    .from("questions")
    .select("*")
    .order("created_at", { ascending: false });

  if (subject) {
    query = query.eq("subject", subject);
  }
  if (roundType) {
    query = query.eq("round_type", roundType);
  }
  if (search) {
    query = query.ilike("body", `%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ questions: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as QuestionInput;

  if (!body.body?.trim() || !body.answer?.trim()) {
    return NextResponse.json(
      { error: "Body and answer are required" },
      { status: 400 }
    );
  }

  const { data, error } = await admin.supabase
    .from("questions")
    .insert({
      round_type: body.round_type,
      subject: body.subject,
      body: body.body.trim(),
      answer: body.answer.trim(),
      time_limit: body.time_limit,
      clues: body.clues ?? null,
      accepted_answers: body.accepted_answers ?? null,
      image_url: body.image_url ?? null,
      created_by: admin.user.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ question: data }, { status: 201 });
}
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { ROUND_ORDER } from "@/lib/constants";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: contest, error: fetchError } = await admin.supabase
    .from("contests")
    .select("id, status")
    .eq("id", id)
    .single();

  if (fetchError || !contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  if (contest.status !== "published") {
    return NextResponse.json(
      { error: "Only published contests can be started" },
      { status: 400 }
    );
  }

  const { count } = await admin.supabase
    .from("contest_students")
    .select("id", { count: "exact", head: true })
    .eq("contest_id", id);

  if (!count || count === 0) {
    return NextResponse.json(
      { error: "At least one student must be logged in" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  const { data, error } = await admin.supabase
    .from("contests")
    .update({
      status: "active",
      started_at: now,
      current_round: ROUND_ORDER[0],
      current_question_index: 0,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await admin.supabase
    .from("contest_students")
    .update({ status: "active" })
    .eq("contest_id", id)
    .eq("status", "waiting");

  return NextResponse.json({ contest: data });
}
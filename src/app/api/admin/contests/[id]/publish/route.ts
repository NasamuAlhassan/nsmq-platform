import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: contest, error: contestError } = await admin.supabase
    .from("contests")
    .select("id, status")
    .eq("id", id)
    .single();

  if (contestError || !contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  if (contest.status !== "draft") {
    return NextResponse.json(
      { error: "Only draft contests can be published" },
      { status: 400 }
    );
  }

  const { count, error: countError } = await admin.supabase
    .from("contest_questions")
    .select("id", { count: "exact", head: true })
    .eq("contest_id", id);

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  if (!count || count === 0) {
    return NextResponse.json(
      { error: "Assign at least one question before publishing" },
      { status: 400 }
    );
  }

  const { data, error } = await admin.supabase
    .from("contests")
    .update({ status: "published" })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ contest: data });
}
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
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

  if (!contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  if (contest.status !== "active") {
    return NextResponse.json(
      { error: "Only active contests can be ended" },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  const { data, error } = await admin.supabase
    .from("contests")
    .update({
      status: "ended",
      ended_at: now,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ contest: data });
}
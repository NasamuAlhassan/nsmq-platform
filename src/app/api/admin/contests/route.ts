import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { generateSessionCode } from "@/lib/session-code";

async function uniqueSessionCode(
  supabase: Awaited<ReturnType<typeof import("@/lib/supabase/server").createClient>>
): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateSessionCode();
    const { data } = await supabase
      .from("contests")
      .select("id")
      .eq("session_code", code)
      .maybeSingle();

    if (!data) return code;
  }
  throw new Error("Could not generate a unique session code");
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("contests")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ contests: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title } = (await request.json()) as { title?: string };

  if (!title?.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  try {
    const sessionCode = await uniqueSessionCode(admin.supabase);

    const { data, error } = await admin.supabase
      .from("contests")
      .insert({
        title: title.trim(),
        session_code: sessionCode,
        status: "draft",
        created_by: admin.user.id,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ contest: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create contest";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
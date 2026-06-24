import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { ROUND_LABELS } from "@/lib/constants";
import type { Question, RoundType } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const { data: contest } = await admin.supabase
    .from("contests")
    .select("*")
    .eq("id", id)
    .single();

  if (!contest) {
    return NextResponse.json({ error: "Contest not found" }, { status: 404 });
  }

  const { count: totalQuestions } = await admin.supabase
    .from("contest_questions")
    .select("id", { count: "exact", head: true })
    .eq("contest_id", id);

  const { data: students } = await admin.supabase
    .from("contest_students")
    .select("id, student_id, status, joined_at, users(name)")
    .eq("contest_id", id)
    .order("joined_at", { ascending: true });

  const { data: allResponses } = await admin.supabase
    .from("responses")
    .select("student_id, question_id, answered_at, questions(round_type)")
    .eq("contest_id", id)
    .order("answered_at", { ascending: false });

  const studentRows = (students ?? []).map((row) => {
    const user = Array.isArray(row.users) ? row.users[0] : row.users;
    const name = (user as { name: string } | null)?.name ?? "Unknown";
    const studentResponses = (allResponses ?? []).filter(
      (r) => r.student_id === row.student_id
    );
    const answeredCount = studentResponses.length;

    let currentRound: string | null = null;
    const latest = studentResponses[0];
    if (latest) {
      const q = Array.isArray(latest.questions)
        ? latest.questions[0]
        : latest.questions;
      const rt = (q as Question | null)?.round_type as RoundType | undefined;
      currentRound = rt ? ROUND_LABELS[rt] : null;
    }

    let connectionStatus: "active" | "idle" | "completed" = "idle";
    if (row.status === "completed") {
      connectionStatus = "completed";
    } else if (row.status === "active" && answeredCount > 0) {
      connectionStatus = "active";
    } else if (row.status === "active") {
      connectionStatus = "active";
    }

    return {
      id: row.id,
      name,
      status: row.status,
      connectionStatus,
      answeredCount,
      totalQuestions: totalQuestions ?? 0,
      currentRound,
      progressPercent:
        totalQuestions && totalQuestions > 0
          ? Math.round((answeredCount / totalQuestions) * 100)
          : 0,
    };
  });

  const { count: loggedIn } = await admin.supabase
    .from("contest_students")
    .select("id", { count: "exact", head: true })
    .eq("contest_id", id);

  return NextResponse.json({
    contest,
    students: studentRows,
    stats: {
      loggedIn: loggedIn ?? 0,
      totalQuestions: totalQuestions ?? 0,
    },
  });
}
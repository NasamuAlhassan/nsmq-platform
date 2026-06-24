import { NextResponse } from "next/server";
import { requireStudent } from "@/lib/student-auth";
import { createServiceClient } from "@/lib/supabase/server";
import {
  encodeStudentSession,
  STUDENT_SESSION_COOKIE,
  studentSessionCookieOptions,
} from "@/lib/student-session";

export async function POST(request: Request) {
  try {
    const student = await requireStudent();
    if (!student) {
      return NextResponse.json(
        { error: "Sign in with your student username and password first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const sessionCode =
      typeof body.sessionCode === "string"
        ? body.sessionCode.trim().toUpperCase()
        : "";

    if (!sessionCode || sessionCode.length < 4) {
      return NextResponse.json(
        { error: "Please enter a valid session code." },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();

    const { data: contest, error: contestError } = await supabase
      .from("contests")
      .select("id, title, session_code, status")
      .eq("session_code", sessionCode)
      .in("status", ["published", "active"])
      .maybeSingle();

    if (contestError) {
      console.error(contestError);
      return NextResponse.json(
        { error: "Unable to verify session code." },
        { status: 500 }
      );
    }

    if (!contest) {
      return NextResponse.json(
        { error: "Session code not found or contest is not open." },
        { status: 404 }
      );
    }

    if (contest.status === "active") {
      return NextResponse.json(
        { error: "This contest has already started. Late joins are not allowed." },
        { status: 403 }
      );
    }

    const { data: existingJoin } = await supabase
      .from("contest_students")
      .select("id")
      .eq("contest_id", contest.id)
      .eq("student_id", student.profile.id)
      .maybeSingle();

    let contestStudentId = existingJoin?.id;

    if (!contestStudentId) {
      const { data: contestStudent, error: joinError } = await supabase
        .from("contest_students")
        .insert({
          contest_id: contest.id,
          student_id: student.profile.id,
          status: "waiting",
        })
        .select("id")
        .single();

      if (joinError || !contestStudent) {
        console.error(joinError);
        return NextResponse.json(
          { error: "Unable to join contest." },
          { status: 500 }
        );
      }

      contestStudentId = contestStudent.id;
    }

    const token = encodeStudentSession({
      studentId: student.profile.id,
      studentName: student.profile.name,
      contestId: contest.id,
      contestStudentId,
      sessionCode: contest.session_code,
    });

    const response = NextResponse.json({
      contestTitle: contest.title,
      studentName: student.profile.name,
    });

    response.cookies.set(
      STUDENT_SESSION_COOKIE,
      token,
      studentSessionCookieOptions()
    );

    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
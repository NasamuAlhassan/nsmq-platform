import { NextResponse } from "next/server";
import {
  isValidUsername,
  normalizeUsername,
  studentAuthEmail,
  usernameValidationMessage,
} from "@/lib/auth-helpers";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await admin.supabase
    .from("users")
    .select("id, name, username, created_at")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ students: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const usernameRaw = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    const username = normalizeUsername(usernameRaw);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Enter the student's full name." }, { status: 400 });
    }

    const usernameError = usernameValidationMessage(usernameRaw);
    if (usernameError) {
      return NextResponse.json({ error: usernameError }, { status: 400 });
    }

    if (!isValidUsername(username)) {
      return NextResponse.json({ error: "Invalid username." }, { status: 400 });
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const service = createServiceClient();

    const { data: existing } = await service
      .from("users")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }

    const { data, error } = await service.auth.admin.createUser({
      email: studentAuthEmail(username),
      password,
      email_confirm: true,
      user_metadata: {
        role: "student",
        name,
        username,
      },
    });

    if (error) {
      const message = error.message.includes("already been registered")
        ? "That username is already taken."
        : error.message;
      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json({
      student: {
        id: data.user?.id,
        name,
        username,
        created_at: data.user?.created_at,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to create student account." },
      { status: 500 }
    );
  }
}
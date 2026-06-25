import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Constant-time compare that also tolerates differing lengths without leaking
 * timing information about the prefix.
 */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const inviteCode = typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";
    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : email.split("@")[0];

    // Single-team deployment: coach signup is gated by an invite code.
    // Fail closed if the code is not configured on the server.
    const expectedCode = process.env.ADMIN_SIGNUP_CODE?.trim();
    if (!expectedCode) {
      return NextResponse.json(
        {
          error:
            "Coach signup is disabled. Set ADMIN_SIGNUP_CODE in the server environment, or create the account with scripts/create-admin.mjs.",
        },
        { status: 403 }
      );
    }
    if (!inviteCode || !safeEqual(inviteCode, expectedCode)) {
      return NextResponse.json(
        { error: "Invalid invite code." },
        { status: 403 }
      );
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: "admin",
        name,
      },
    });

    if (error) {
      const message =
        error.message.includes("already been registered") ||
        error.message.includes("already exists")
          ? "An account with this email already exists."
          : error.message;
      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      email: data.user?.email,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to create account. Please try again." },
      { status: 500 }
    );
  }
}

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { STUDENT_SESSION_COOKIE } from "@/lib/student-session-constants";
import type { StudentSession } from "@/types/database";

export { STUDENT_SESSION_COOKIE };

const MIN_SECRET_LENGTH = 16;

function getSecret() {
  const secret = process.env.STUDENT_SESSION_SECRET;
  if (!secret || secret.trim().length < MIN_SECRET_LENGTH) {
    throw new Error(
      `STUDENT_SESSION_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters. ` +
        "Generate one with: openssl rand -base64 32"
    );
  }
  return secret;
}

function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function encodeStudentSession(session: StudentSession): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = sign(payload);
  return `${payload}.${signature}`;
}

export function decodeStudentSession(token: string): StudentSession | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as StudentSession;
  } catch {
    return null;
  }
}

export async function getStudentSession(): Promise<StudentSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeStudentSession(token);
}

export function studentSessionCookieOptions(maxAge = 60 * 60 * 8) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
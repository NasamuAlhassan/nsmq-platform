import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  decodeStudentSession,
  STUDENT_SESSION_COOKIE,
} from "@/lib/student-session";
import type { StudentSession, User } from "@/types/database";
import type { User as AuthUser } from "@supabase/supabase-js";

export type StudentContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: AuthUser;
  profile: User;
};

export async function requireStudent(): Promise<StudentContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "student") {
    return null;
  }

  return { supabase, user, profile: profile as User };
}

export async function requireStudentSession(): Promise<StudentSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeStudentSession(token);
}
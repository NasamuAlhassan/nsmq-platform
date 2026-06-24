import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

export type AdminContext = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: User;
};

export async function requireAdmin(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return null;
  }

  return { supabase, user };
}
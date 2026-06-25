"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface AdminHeaderProps {
  email?: string | null;
}

export function AdminHeader({ email }: AdminHeaderProps) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3.5 lg:px-8">
      <p className="truncate text-sm text-slate-600">
        <span className="text-slate-400">Signed in as </span>
        <span className="font-medium text-nsmq-navy">{email ?? "Coach"}</span>
      </p>
      <button type="button" onClick={handleSignOut} className="btn-outline py-2">
        Sign out
      </button>
    </header>
  );
}
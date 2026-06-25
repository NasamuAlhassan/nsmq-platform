"use client";

import { AuthShell } from "@/components/ui/AuthShell";
import { studentAuthEmail } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function ContestLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [sessionCode, setSessionCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: studentAuthEmail(username),
      password,
    });

    if (signInError) {
      setLoading(false);
      setError("Username or password is incorrect.");
      return;
    }

    const response = await fetch("/api/auth/student/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionCode }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      await supabase.auth.signOut();
      setError(data.error ?? "Could not join this session.");
      return;
    }

    router.push("/contest/ready");
    router.refresh();
  }

  return (
    <AuthShell
      variant="dark"
      title="Join contest"
      subtitle="Enter the login your coach gave you, then the session code on the board."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="username" className="block text-sm font-medium text-slate-300">
            Username
          </label>
          <input
            id="username"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field-dark mt-2"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-300">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field-dark mt-2"
          />
        </div>

        <div>
          <label
            htmlFor="sessionCode"
            className="block text-sm font-medium text-slate-300"
          >
            Session code
          </label>
          <input
            id="sessionCode"
            type="text"
            required
            value={sessionCode}
            onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
            className="input-field-dark mt-2 text-center font-mono text-xl tracking-[0.25em]"
            maxLength={8}
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-gold w-full py-3.5 text-base disabled:opacity-60"
        >
          {loading ? "Joining…" : "Join contest"}
        </button>
      </form>
    </AuthShell>
  );
}
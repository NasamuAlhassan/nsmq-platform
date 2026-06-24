"use client";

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
      setError("Invalid username or password.");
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
      setError(data.error ?? "Unable to join contest.");
      return;
    }

    router.push("/contest/ready");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="w-full max-w-md">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-nsmq-gold">
          NSMQ Practice
        </p>
        <h1 className="mt-3 text-center font-heading text-3xl font-bold">
          Enter contest
        </h1>
        <p className="mt-2 text-center text-sm text-slate-400">
          Sign in with the username and password from your coach, then enter the
          session code.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-slate-300"
            >
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-lg text-white outline-none ring-nsmq-gold focus:ring-2"
              placeholder="kwame.mensah"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-300"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-lg text-white outline-none ring-nsmq-gold focus:ring-2"
              placeholder="••••••••"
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
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 text-center font-mono text-2xl tracking-[0.3em] text-white outline-none ring-nsmq-gold focus:ring-2"
              placeholder="ABC123"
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
            className="w-full rounded-xl bg-nsmq-gold px-4 py-4 text-lg font-semibold text-nsmq-navy transition hover:bg-nsmq-gold/90 disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Enter contest"}
          </button>
        </form>
      </div>
    </main>
  );
}
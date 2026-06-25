"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ReadyScreenProps {
  studentName: string;
  contestId: string;
  initialRoster: string[];
}

export function ReadyScreen({
  studentName,
  contestId,
  initialRoster,
}: ReadyScreenProps) {
  const router = useRouter();
  const [roster, setRoster] = useState(initialRoster);
  const [status, setStatus] = useState<"waiting" | "starting">("waiting");

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`contest:${contestId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contest_students",
          filter: `contest_id=eq.${contestId}`,
        },
        async () => {
          const { data } = await supabase
            .from("contest_students")
            .select("users(name)")
            .eq("contest_id", contestId)
            .order("joined_at", { ascending: true });

          if (data) {
            const names = data
              .map((row) => {
                const user = row.users as { name: string } | { name: string }[] | null;
                if (Array.isArray(user)) return user[0]?.name;
                return user?.name;
              })
              .filter((name): name is string => Boolean(name))
              .map((name) => name.split(" ")[0]);

            setRoster(names);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "contests",
          filter: `id=eq.${contestId}`,
        },
        (payload) => {
          const next = payload.new as { status?: string };
          if (next.status === "active") {
            setStatus("starting");
            router.push("/contest/play");
          }
        }
      )
      .subscribe();

    const poll = setInterval(async () => {
      const { data } = await supabase
        .from("contests")
        .select("status")
        .eq("id", contestId)
        .maybeSingle();

      if (data?.status === "active") {
        setStatus("starting");
        router.push("/contest/play");
      }
    }, 5000);

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [contestId, router]);

  async function handleLeave() {
    await fetch("/api/auth/student/logout", { method: "POST" });
    router.push("/contest");
    router.refresh();
  }

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-4 pb-safe sm:px-6">
      <div className="w-full max-w-md text-center">
        <p className="text-sm text-nsmq-gold">You are in</p>
        <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
          {studentName}
        </h1>

        <div className="mt-10 flex items-center justify-center gap-3">
          <span
            className={`h-3 w-3 rounded-full ${
              status === "waiting"
                ? "animate-pulse bg-nsmq-gold"
                : "bg-nsmq-success"
            }`}
          />
          <p className="text-lg text-slate-300">
            {status === "waiting"
              ? "Waiting for coach to start…"
              : "Contest is starting…"}
          </p>
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6 text-left">
          <p className="text-sm font-medium text-slate-400">
            In the waiting room ({roster.length})
          </p>
          {roster.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Waiting for others to join.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {roster.map((name) => (
                <li
                  key={name}
                  className="rounded-full bg-white/10 px-3 py-1 text-sm text-slate-200"
                >
                  {name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={handleLeave}
          className="mt-8 text-sm text-slate-500 underline-offset-4 hover:text-slate-300 hover:underline"
        >
          Leave session
        </button>
      </div>
    </main>
  );
}
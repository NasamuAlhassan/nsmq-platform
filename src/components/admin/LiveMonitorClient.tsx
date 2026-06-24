"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CONTEST_STATUS_LABELS } from "@/lib/constants";
import type { Contest } from "@/types/database";

type StudentRow = {
  id: string;
  name: string;
  status: string;
  connectionStatus: "active" | "idle" | "completed";
  answeredCount: number;
  totalQuestions: number;
  currentRound: string | null;
  progressPercent: number;
};

interface LiveMonitorClientProps {
  contestId: string;
  initialContest: Contest;
}

export function LiveMonitorClient({
  contestId,
  initialContest,
}: LiveMonitorClientProps) {
  const [contest, setContest] = useState(initialContest);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [stats, setStats] = useState({ loggedIn: 0, totalQuestions: 0 });
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMonitor = useCallback(async () => {
    const res = await fetch(`/api/admin/contests/${contestId}/monitor`);
    const data = await res.json();
    if (res.ok) {
      setContest(data.contest);
      setStudents(data.students ?? []);
      setStats(data.stats ?? { loggedIn: 0, totalQuestions: 0 });
    }
  }, [contestId]);

  useEffect(() => {
    loadMonitor();
    const id = setInterval(loadMonitor, 3000);
    return () => clearInterval(id);
  }, [loadMonitor]);

  async function handleStart() {
    setStarting(true);
    setError(null);
    const res = await fetch(`/api/admin/contests/${contestId}/start`, {
      method: "POST",
    });
    const data = await res.json();
    setStarting(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to start");
      return;
    }
    setContest(data.contest);
    loadMonitor();
  }

  async function handleEnd() {
    if (!confirm("End this contest for all students?")) return;
    setEnding(true);
    setError(null);
    const res = await fetch(`/api/admin/contests/${contestId}/end`, {
      method: "POST",
    });
    const data = await res.json();
    setEnding(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to end");
      return;
    }
    setContest(data.contest);
    loadMonitor();
  }

  const statusColor: Record<string, string> = {
    active: "border-green-500/50 bg-green-50",
    idle: "border-slate-200 bg-white",
    completed: "border-slate-300 bg-slate-50",
  };

  const dotColor: Record<string, string> = {
    active: "bg-nsmq-success",
    idle: "bg-slate-300",
    completed: "bg-slate-400",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/admin/contests/${contestId}`}
            className="text-sm text-slate-500 hover:text-nsmq-navy"
          >
            ← Back to builder
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
            Live Monitor
          </h1>
          <p className="mt-1 text-slate-600">
            {contest.title} · Code{" "}
            <span className="font-mono font-semibold text-nsmq-gold">
              {contest.session_code}
            </span>
            {" · "}
            {CONTEST_STATUS_LABELS[contest.status]}
          </p>
        </div>

        <div className="flex gap-2">
          {contest.status === "published" && (
            <button
              type="button"
              onClick={handleStart}
              disabled={starting || stats.loggedIn === 0}
              className="rounded-lg bg-nsmq-success px-6 py-3 text-sm font-bold text-white hover:bg-nsmq-success/90 disabled:opacity-50"
            >
              {starting ? "Starting…" : "START CONTEST"}
            </button>
          )}
          {(contest.status === "active" || contest.status === "ended") && (
            <Link
              href={`/admin/contests/${contestId}/marking`}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Mark POTD
            </Link>
          )}
          {contest.status === "active" && (
            <button
              type="button"
              onClick={handleEnd}
              disabled={ending}
              className="rounded-lg border border-nsmq-error px-4 py-2 text-sm font-semibold text-nsmq-error hover:bg-red-50 disabled:opacity-50"
            >
              {ending ? "Ending…" : "End contest"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-nsmq-error">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Students logged in</p>
          <p className="font-heading text-3xl font-bold text-nsmq-navy">
            {stats.loggedIn}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Questions in contest</p>
          <p className="font-heading text-3xl font-bold text-nsmq-navy">
            {stats.totalQuestions}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Status</p>
          <p className="font-heading text-3xl font-bold text-nsmq-navy capitalize">
            {contest.status}
          </p>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          No students logged in yet. Share session code{" "}
          <span className="font-mono font-semibold">{contest.session_code}</span>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => (
            <div
              key={s.id}
              className={`rounded-xl border p-4 ${statusColor[s.connectionStatus]}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${dotColor[s.connectionStatus]}`}
                />
                <span className="font-medium text-nsmq-navy">{s.name}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">
                {s.currentRound ?? "Not started"} · {s.answeredCount}/
                {s.totalQuestions} answered
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-nsmq-gold transition-all"
                  style={{ width: `${s.progressPercent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
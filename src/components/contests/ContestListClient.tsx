"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CONTEST_STATUS_LABELS } from "@/lib/constants";
import type { Contest } from "@/types/database";

export function ContestListClient() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [showForm, setShowForm] = useState(false);

  const loadContests = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/contests");
    const data = await res.json();
    setContests(data.contests ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadContests();
  }, [loadContests]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setCreating(true);
    const res = await fetch("/api/admin/contests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim() }),
    });
    const data = await res.json();
    setCreating(false);

    if (res.ok && data.contest) {
      setTitle("");
      setShowForm(false);
      window.location.href = `/admin/contests/${data.contest.id}`;
    }
  }

  const statusColors: Record<Contest["status"], string> = {
    draft: "bg-slate-100 text-slate-700",
    published: "bg-blue-100 text-blue-800",
    active: "bg-green-100 text-green-800",
    ended: "bg-slate-200 text-slate-600",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
            Contests
          </h1>
          <p className="mt-2 text-slate-600">
            Build 5-round contests, generate session codes, and publish for
            students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-nsmq-navy px-4 py-2 text-sm font-semibold text-white hover:bg-nsmq-navy/90"
        >
          New contest
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"
        >
          <label className="min-w-[240px] flex-1">
            <span className="text-sm font-medium text-slate-700">
              Contest title
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. March Selection Trial"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </label>
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-nsmq-gold px-4 py-2 text-sm font-semibold text-nsmq-navy disabled:opacity-50"
          >
            {creating ? "Creating…" : "Create draft"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading contests…</p>
      ) : contests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          No contests yet. Create your first draft to get started.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Session code</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {contests.map((c) => (
                <tr key={c.id} className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium text-nsmq-navy">
                    {c.title}
                  </td>
                  <td className="px-4 py-3 font-mono text-nsmq-gold">
                    {c.session_code}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[c.status]}`}
                    >
                      {CONTEST_STATUS_LABELS[c.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      {(c.status === "published" || c.status === "active") && (
                        <Link
                          href={`/admin/contests/${c.id}/live`}
                          className="font-medium text-nsmq-success hover:underline"
                        >
                          Live
                        </Link>
                      )}
                      <Link
                        href={`/admin/contests/${c.id}`}
                        className="font-medium text-nsmq-navy hover:underline"
                      >
                        Open
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
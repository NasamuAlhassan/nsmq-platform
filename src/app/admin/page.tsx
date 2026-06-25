import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { createClient } from "@/lib/supabase/server";
import type { ContestStatus } from "@/types/database";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const { count: contestsRun } = await supabase
    .from("contests")
    .select("id", { count: "exact", head: true })
    .eq("status", "ended");

  const { count: studentsTracked } = await supabase
    .from("contest_students")
    .select("id", { count: "exact", head: true });

  const { data: scoredStudents } = await supabase
    .from("contest_students")
    .select("final_score")
    .not("final_score", "is", null);

  const avgScore =
    scoredStudents && scoredStudents.length > 0
      ? Math.round(
          scoredStudents.reduce((s, r) => s + (r.final_score ?? 0), 0) /
            scoredStudents.length
        )
      : null;

  const { data: recentContests } = await supabase
    .from("contests")
    .select("id, title, session_code, status, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const kpis = [
    { label: "Contests completed", value: String(contestsRun ?? 0) },
    { label: "Student entries", value: String(studentsTracked ?? 0) },
    {
      label: "Average final score",
      value: avgScore !== null ? String(avgScore) : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-nsmq-navy sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Overview of recent sessions and team performance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-5">
            <p className="text-sm text-slate-500">{kpi.label}</p>
            <p className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
            Recent contests
          </h2>
          <Link href="/admin/contests" className="text-sm font-medium text-nsmq-navy hover:underline">
            View all
          </Link>
        </div>

        {!recentContests || recentContests.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No contests yet.{" "}
            <Link href="/admin/contests" className="font-medium text-nsmq-navy hover:underline">
              Create your first draft
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {recentContests.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-medium text-nsmq-navy">{c.title}</span>
                  <span className="font-mono text-xs text-nsmq-gold">
                    {c.session_code}
                  </span>
                  <StatusBadge status={c.status as ContestStatus} />
                </div>
                <div className="flex gap-4">
                  {(c.status === "ended" || c.status === "active") && (
                    <Link
                      href={`/admin/analytics?contest=${c.id}`}
                      className="font-medium text-nsmq-navy hover:underline"
                    >
                      Analytics
                    </Link>
                  )}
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
                    className="text-slate-500 hover:text-nsmq-navy hover:underline"
                  >
                    Open
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
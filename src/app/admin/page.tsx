import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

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
    { label: "Contests run", value: String(contestsRun ?? 0) },
    { label: "Students tracked", value: String(studentsTracked ?? 0) },
    {
      label: "Avg score (month)",
      value: avgScore !== null ? String(avgScore) : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
          Dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Run contests, review analytics, and export reports for coordinators.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <p className="text-sm text-slate-500">{kpi.label}</p>
            <p className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
          Recent sessions
        </h2>
        {!recentContests || recentContests.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No contests yet. Create your first session from the Contests tab.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {recentContests.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <span className="font-medium text-nsmq-navy">{c.title}</span>
                  <span className="ml-2 font-mono text-xs text-nsmq-gold">
                    {c.session_code}
                  </span>
                  <span className="ml-2 capitalize text-slate-400">
                    {c.status}
                  </span>
                </div>
                <div className="flex gap-3">
                  {(c.status === "ended" || c.status === "active") && (
                    <Link
                      href={`/admin/analytics`}
                      className="text-nsmq-navy hover:underline"
                    >
                      Analytics
                    </Link>
                  )}
                  <Link
                    href={`/admin/contests/${c.id}`}
                    className="text-slate-500 hover:underline"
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
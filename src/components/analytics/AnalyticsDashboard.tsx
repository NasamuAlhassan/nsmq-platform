"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ContestAnalytics, StudentAnalytics } from "@/lib/analytics/types";
import { ROUND_LABELS, SUBJECT_LABELS } from "@/lib/constants";
import type { Subject } from "@/types/database";

const CLUE_COLORS = ["#C9A84C", "#EA580C", "#DC2626", "#6366F1"];

type ContestOption = { id: string; title: string; session_code: string; status: string };

export function AnalyticsDashboard() {
  const searchParams = useSearchParams();
  const contestFromUrl = searchParams.get("contest");

  const [contests, setContests] = useState<ContestOption[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [analytics, setAnalytics] = useState<ContestAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [computing, setComputing] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentAnalytics | null>(null);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  useEffect(() => {
    fetch("/api/admin/contests")
      .then((r) => r.json())
      .then((d) => {
        const ended = (d.contests ?? []).filter(
          (c: ContestOption) => c.status === "ended" || c.status === "active"
        );
        setContests(ended);
        if (ended.length === 0) return;

        const preferred = contestFromUrl;
        const match = preferred
          ? ended.find((c: ContestOption) => c.id === preferred)
          : null;
        setSelectedId(match?.id ?? ended[0].id);
      });
  }, [contestFromUrl]);

  const loadAnalytics = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true);
    const res = await fetch(`/api/admin/analytics/${selectedId}`);
    const data = await res.json();
    setAnalytics(data.analytics ?? null);
    if (data.analytics?.students?.[0]) {
      setSelectedStudent(data.analytics.students[0]);
    }
    setLoading(false);
  }, [selectedId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  async function handleCompute() {
    if (!selectedId) return;
    setComputing(true);
    await fetch(`/api/admin/analytics/${selectedId}`, { method: "POST" });
    setComputing(false);
    loadAnalytics();
  }

  const radarData = selectedStudent
    ? (Object.keys(SUBJECT_LABELS) as Subject[]).map((s) => ({
        subject: SUBJECT_LABELS[s],
        accuracy: selectedStudent.subjects[s].accuracy,
      }))
    : [];

  const roundBarData = selectedStudent
    ? Object.entries(selectedStudent.rounds).map(([round, stats]) => ({
        round: ROUND_LABELS[round as keyof typeof ROUND_LABELS],
        score: stats.score,
        correct: stats.correct,
      }))
    : [];

  const studentA = analytics?.students.find((s) => s.studentId === compareA);
  const studentB = analytics?.students.find((s) => s.studentId === compareB);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
            Analytics
          </h1>
          <p className="mt-2 text-slate-600">
            Per-student performance, subject heatmaps, and round breakdowns.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {contests.length === 0 && (
              <option value="">No completed contests</option>
            )}
            {contests.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.session_code})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleCompute}
            disabled={computing || !selectedId}
            className="rounded-lg bg-nsmq-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {computing ? "Computing…" : "Compute scores"}
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading analytics…</p>
      ) : !analytics ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          Select a contest to view analytics.
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">Avg time</th>
                  <th className="px-4 py-3">Bio</th>
                  <th className="px-4 py-3">Chem</th>
                  <th className="px-4 py-3">Phys</th>
                  <th className="px-4 py-3">Maths</th>
                </tr>
              </thead>
              <tbody>
                {analytics.students.map((s) => (
                  <tr
                    key={s.studentId}
                    className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${
                      selectedStudent?.studentId === s.studentId
                        ? "bg-nsmq-gold/10"
                        : ""
                    }`}
                    onClick={() => setSelectedStudent(s)}
                  >
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 font-semibold text-nsmq-gold">
                      {s.totalScore}
                    </td>
                    <td className="px-4 py-3">{s.accuracyPercent}%</td>
                    <td className="px-4 py-3">
                      {(s.avgResponseTimeMs / 1000).toFixed(1)}s
                    </td>
                    <td className="px-4 py-3">{s.subjects.biology.accuracy}%</td>
                    <td className="px-4 py-3">{s.subjects.chemistry.accuracy}%</td>
                    <td className="px-4 py-3">{s.subjects.physics.accuracy}%</td>
                    <td className="px-4 py-3">{s.subjects.maths.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedStudent && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
                  Subject heatmap — {selectedStudent.name}
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <Radar
                        name="Accuracy %"
                        dataKey="accuracy"
                        stroke="#C9A84C"
                        fill="#C9A84C"
                        fillOpacity={0.4}
                      />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
                  Round scores — {selectedStudent.name}
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={roundBarData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="round" tick={{ fontSize: 10 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="score" fill="#0D1B2A" name="Points" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {analytics.speedRace.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
                Speed Race leaderboard
              </h2>
              <div className="mt-4 space-y-4">
                {analytics.speedRace.map((q) => (
                  <div key={q.questionId}>
                    <p className="text-sm font-medium text-slate-700">
                      {q.body}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {q.rankings.slice(0, 5).map((r) => (
                        <span
                          key={r.studentId}
                          className={`rounded-full px-3 py-1 text-xs ${
                            r.points > 0
                              ? "bg-green-100 text-green-800"
                              : r.points < 0
                                ? "bg-red-100 text-red-800"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          #{r.rank} {r.studentName}: {r.points > 0 ? "+" : ""}
                          {r.points}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {analytics.riddlesClues.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
                Riddles — clue distribution
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.riddlesClues}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {analytics.riddlesClues.map((_, i) => (
                        <Cell
                          key={i}
                          fill={CLUE_COLORS[i % CLUE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-lg font-semibold text-nsmq-navy">
              Head-to-head comparison
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <select
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Student A</option>
                {analytics.students.map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Student B</option>
                {analytics.students.map((s) => (
                  <option key={s.studentId} value={s.studentId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            {studentA && studentB && (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {[studentA, studentB].map((s) => (
                  <div
                    key={s.studentId}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-semibold text-nsmq-navy">{s.name}</p>
                    <dl className="mt-2 space-y-1 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Total score</dt>
                        <dd className="font-medium">{s.totalScore}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Accuracy</dt>
                        <dd>{s.accuracyPercent}%</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Avg response</dt>
                        <dd>{(s.avgResponseTimeMs / 1000).toFixed(1)}s</dd>
                      </div>
                      {(Object.keys(SUBJECT_LABELS) as Subject[]).map((sub) => (
                        <div key={sub} className="flex justify-between">
                          <dt className="text-slate-500">
                            {SUBJECT_LABELS[sub]}
                          </dt>
                          <dd>{s.subjects[sub].accuracy}%</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
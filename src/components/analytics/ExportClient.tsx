"use client";

import { useEffect, useState } from "react";

type ContestOption = {
  id: string;
  title: string;
  session_code: string;
  status: string;
};

export function ExportClient() {
  const [contests, setContests] = useState<ContestOption[]>([]);
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    fetch("/api/admin/contests")
      .then((r) => r.json())
      .then((d) => {
        const eligible = (d.contests ?? []).filter(
          (c: ContestOption) =>
            c.status === "ended" || c.status === "active"
        );
        setContests(eligible);
        if (eligible.length > 0) setSelectedId(eligible[0].id);
      });
  }, []);

  const selected = contests.find((c) => c.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
          Export
        </h1>
        <p className="mt-2 text-slate-600">
          Download contest reports as CSV or PDF for coordinators.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Contest</span>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="mt-2 w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {contests.length === 0 && (
              <option value="">No contests available</option>
            )}
            {contests.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.session_code}) — {c.status}
              </option>
            ))}
          </select>
        </label>

        {selected && (
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={`/api/admin/analytics/${selectedId}/export/csv`}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-nsmq-navy hover:bg-slate-50"
            >
              Download CSV
            </a>
            <a
              href={`/api/admin/analytics/${selectedId}/export/pdf`}
              className="rounded-lg bg-nsmq-gold px-5 py-2.5 text-sm font-semibold text-nsmq-navy hover:bg-nsmq-gold/90"
            >
              Download PDF
            </a>
            <a
              href={`/admin/analytics`}
              className="rounded-lg px-5 py-2.5 text-sm text-slate-500 hover:text-nsmq-navy"
            >
              View in Analytics →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
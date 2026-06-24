"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type PotdRow = {
  responseId: string;
  studentId: string;
  studentName: string;
  answerGiven: string | null;
  currentMarks: number | null;
  questionBody: string;
  marks: number | null;
  notes: string | null;
};

interface PotdMarkingClientProps {
  contestId: string;
  contestTitle: string;
}

export function PotdMarkingClient({
  contestId,
  contestTitle,
}: PotdMarkingClientProps) {
  const [rows, setRows] = useState<PotdRow[]>([]);
  const [draft, setDraft] = useState<Record<string, { marks: number; notes: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/contests/${contestId}/potd`);
    const data = await res.json();
    const responses = (data.responses ?? []) as PotdRow[];
    setRows(responses);
    const initial: Record<string, { marks: number; notes: string }> = {};
    for (const r of responses) {
      initial[r.responseId] = {
        marks: r.marks ?? 0,
        notes: r.notes ?? "",
      };
    }
    setDraft(initial);
    setLoading(false);
  }, [contestId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    const marks = Object.entries(draft).map(([responseId, v]) => ({
      responseId,
      marks: v.marks,
      notes: v.notes || undefined,
    }));

    const res = await fetch(`/api/admin/contests/${contestId}/potd`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marks }),
    });

    setSaving(false);
    if (res.ok) {
      setMessage("Marks saved. Run Compute scores in Analytics to update totals.");
      load();
    } else {
      const data = await res.json();
      setMessage(data.error ?? "Failed to save");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/admin/contests/${contestId}/live`}
          className="text-sm text-slate-500 hover:text-nsmq-navy"
        >
          ← Back to live monitor
        </Link>
        <h1 className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
          Problem of the Day — Marking
        </h1>
        <p className="mt-2 text-slate-600">{contestTitle}</p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          No Problem of the Day responses for this contest.
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <div
              key={row.responseId}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-nsmq-navy">
                    {row.studentName}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Answer:{" "}
                    <span className="font-mono">
                      {row.answerGiven ?? "(no answer)"}
                    </span>
                  </p>
                </div>
                <label className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">
                    Marks (0–10)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={draft[row.responseId]?.marks ?? 0}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        [row.responseId]: {
                          ...draft[row.responseId],
                          marks: Math.min(
                            10,
                            Math.max(0, Number(e.target.value))
                          ),
                        },
                      })
                    }
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="Coach notes (optional)"
                value={draft[row.responseId]?.notes ?? ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    [row.responseId]: {
                      ...draft[row.responseId],
                      notes: e.target.value,
                    },
                  })
                }
                className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-nsmq-navy px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save all marks"}
          </button>
        </div>
      )}

      {message && (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-nsmq-success">
          {message}
        </p>
      )}
    </div>
  );
}
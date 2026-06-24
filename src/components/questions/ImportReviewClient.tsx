"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExtractedQuestionCard } from "@/components/questions/ExtractedQuestionCard";
import type { ExtractedQuestion } from "@/lib/gemini/extract-questions";

interface ImportReviewClientProps {
  initialQuestions: ExtractedQuestion[];
  fileName: string;
}

export function ImportReviewClient({
  initialQuestions,
  fileName,
}: ImportReviewClientProps) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initialQuestions);
  const [selected, setSelected] = useState<boolean[]>(
    initialQuestions.map(() => true)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateQuestion(index: number, updated: ExtractedQuestion) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? updated : q)));
  }

  function toggleSelected(index: number, value: boolean) {
    setSelected((prev) => prev.map((s, i) => (i === index ? value : s)));
  }

  function selectAll(value: boolean) {
    setSelected(questions.map(() => value));
  }

  async function handleSave() {
    const toSave = questions.filter((_, i) => selected[i]);
    if (toSave.length === 0) {
      setError("Select at least one question to save");
      return;
    }

    setSaving(true);
    setError(null);

    const res = await fetch("/api/admin/questions/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: toSave }),
    });

    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to save questions");
      return;
    }

    router.push("/admin/questions");
    router.refresh();
  }

  const selectedCount = selected.filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold text-nsmq-navy">
          Review extracted questions
        </h1>
        <p className="mt-2 text-slate-600">
          From <span className="font-medium">{fileName}</span> — edit fields and
          approve before saving to the bank.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => selectAll(true)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
        >
          Select all
        </button>
        <button
          type="button"
          onClick={() => selectAll(false)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
        >
          Deselect all
        </button>
        <span className="text-sm text-slate-500">
          {selectedCount} of {questions.length} selected
        </span>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => (
          <ExtractedQuestionCard
            key={i}
            question={q}
            selected={selected[i]}
            onChange={(updated) => updateQuestion(i, updated)}
            onToggle={(value) => toggleSelected(i, value)}
          />
        ))}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-nsmq-error">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-nsmq-navy px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : `Save ${selectedCount} questions`}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/questions/import")}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium"
        >
          Back
        </button>
      </div>
    </div>
  );
}
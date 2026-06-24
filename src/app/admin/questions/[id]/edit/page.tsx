"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { QuestionEditor } from "@/components/questions/QuestionEditor";
import type { Question, QuestionInput } from "@/types/database";

export default function EditQuestionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/admin/questions/${id}`);
      const data = await res.json();
      if (res.ok) setQuestion(data.question);
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleSubmit(data: QuestionInput) {
    const res = await fetch(`/api/admin/questions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error ?? "Failed to update question");
    }

    router.push("/admin/questions");
    router.refresh();
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading…</p>;
  }

  if (!question) {
    return <p className="text-sm text-nsmq-error">Question not found</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/questions"
          className="text-sm text-slate-500 hover:text-nsmq-navy"
        >
          ← Back to Question Bank
        </Link>
        <h1 className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
          Edit question
        </h1>
      </div>
      <QuestionEditor
        initial={question}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/questions")}
      />
    </div>
  );
}
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { QuestionEditor } from "@/components/questions/QuestionEditor";
import type { QuestionInput } from "@/types/database";

export default function NewQuestionPage() {
  const router = useRouter();

  async function handleSubmit(data: QuestionInput) {
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.error ?? "Failed to create question");
    }

    router.push("/admin/questions");
    router.refresh();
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
          New question
        </h1>
      </div>
      <QuestionEditor
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/questions")}
      />
    </div>
  );
}
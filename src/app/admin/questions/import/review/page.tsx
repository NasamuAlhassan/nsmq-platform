"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImportReviewClient } from "@/components/questions/ImportReviewClient";
import type { ExtractedQuestion } from "@/lib/gemini/extract-questions";

export default function ImportReviewPage() {
  const router = useRouter();
  const [data, setData] = useState<{
    questions: ExtractedQuestion[];
    fileName: string;
  } | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("nsmq-import-questions");
    if (!raw) {
      router.replace("/admin/questions/import");
      return;
    }

    try {
      setData(JSON.parse(raw));
    } catch {
      router.replace("/admin/questions/import");
    }
  }, [router]);

  if (!data) {
    return <p className="text-sm text-slate-500">Loading review…</p>;
  }

  return (
    <ImportReviewClient
      initialQuestions={data.questions}
      fileName={data.fileName}
    />
  );
}
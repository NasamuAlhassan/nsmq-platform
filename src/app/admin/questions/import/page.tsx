import Link from "next/link";
import { PdfUploadPanel } from "@/components/questions/PdfUploadPanel";

export default function ImportQuestionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/questions"
          className="text-sm text-slate-500 hover:text-nsmq-navy"
        >
          ← Question bank
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold text-nsmq-navy sm:text-3xl">
          Import questions
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Upload a document and review extracted questions before adding them to
          the bank.
        </p>
      </div>
      <PdfUploadPanel />
    </div>
  );
}
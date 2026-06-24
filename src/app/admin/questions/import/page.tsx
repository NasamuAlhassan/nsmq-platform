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
          ← Back to Question Bank
        </Link>
        <h1 className="mt-2 font-heading text-3xl font-bold text-nsmq-navy">
          Import questions
        </h1>
        <p className="mt-2 text-slate-600">
          Upload HTML, PDF, DOCX, or Markdown. Gemini extracts structured
          questions for review before saving to the bank.
        </p>
      </div>
      <PdfUploadPanel />
    </div>
  );
}
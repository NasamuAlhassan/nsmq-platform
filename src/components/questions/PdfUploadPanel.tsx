"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ExtractedQuestion } from "@/lib/gemini/extract-questions";
import {
  detectImportFormat,
  SUPPORTED_IMPORT_ACCEPT,
} from "@/lib/gemini/prepare-import";

function formatLabel(file: File): string {
  const format = detectImportFormat(file.name, file.type);
  if (format === "html") return "HTML";
  if (format === "pdf") return "PDF";
  if (format === "docx") return "DOCX";
  if (format === "md") return "Markdown";
  return "Document";
}

export function PdfUploadPanel() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileFormat = file ? detectImportFormat(file.name, file.type) : null;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFile(picked);
    setError(null);
    setTextPreview(null);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!picked) return;

    const format = detectImportFormat(picked.name, picked.type);

    if (format === "md") {
      picked.text().then((text) => setTextPreview(text.slice(0, 8000)));
      return;
    }

    if (format === "html" || format === "pdf") {
      setPreviewUrl(URL.createObjectURL(picked));
    }
  }

  async function handleExtract() {
    if (!file) return;

    setExtracting(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/questions/extract", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setExtracting(false);

    if (!res.ok) {
      setError(data.error ?? "Extraction failed");
      return;
    }

    const questions = data.questions as ExtractedQuestion[];
    if (questions.length === 0) {
      setError("No questions found in this file. Try a different file.");
      return;
    }

    sessionStorage.setItem(
      "nsmq-import-questions",
      JSON.stringify({ questions, fileName: file.name })
    );
    router.push("/admin/questions/import/review");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Upload a question file
          </p>
          <p className="mt-1 text-xs text-slate-500">
            HTML, PDF, DOCX, or Markdown — Gemini extracts structured questions
            with LaTeX.
          </p>
          <input
            type="file"
            accept={SUPPORTED_IMPORT_ACCEPT}
            onChange={handleFileChange}
            className="mt-4 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-nsmq-navy file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-nsmq-navy/90"
          />
        </div>

        {file && (
          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting}
            className="w-full rounded-lg bg-nsmq-gold px-5 py-3 text-sm font-semibold text-nsmq-navy hover:bg-nsmq-gold/90 disabled:opacity-50"
          >
            {extracting
              ? "Extracting questions…"
              : `Extract questions from ${formatLabel(file)}`}
          </button>
        )}

        {error && (
          <div className="space-y-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-nsmq-error">
            <p>{error}</p>
            {(error.includes("quota") ||
              error.includes("rate limit") ||
              error.includes("GROQ_API_KEY") ||
              error.includes("GEMINI_API_KEY")) && (
              <div className="space-y-2 border-t border-red-200 pt-3 text-slate-700">
                <p className="font-medium">Quick fixes:</p>
                <ol className="list-decimal space-y-1 pl-5">
                  <li>
                    Default provider is Groq — get a key at{" "}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="text-nsmq-navy underline"
                    >
                      console.groq.com
                    </a>{" "}
                    (<code className="text-xs">gsk_...</code>) and set{" "}
                    <code className="text-xs">GROQ_API_KEY</code>
                  </li>
                  <li>
                    Or use Gemini: set{" "}
                    <code className="text-xs">AI_EXTRACT_PROVIDER=gemini</code>{" "}
                    and <code className="text-xs">GEMINI_API_KEY=...</code>
                  </li>
                  <li>Restart <code className="text-xs">npm run dev</code></li>
                </ol>
                <Link
                  href="/admin/questions/new"
                  className="inline-block font-medium text-nsmq-navy underline"
                >
                  Or add questions manually →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-medium text-slate-700">File preview</p>
        {previewUrl && (fileFormat === "pdf" || fileFormat === "html") ? (
          <iframe
            src={previewUrl}
            title="File preview"
            className="mt-3 h-[480px] w-full rounded-lg border border-slate-200"
          />
        ) : textPreview ? (
          <pre className="mt-3 max-h-[480px] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            {textPreview}
            {textPreview.length >= 8000 ? "\n\n…" : ""}
          </pre>
        ) : file && fileFormat === "docx" ? (
          <p className="mt-8 text-center text-sm text-slate-400">
            DOCX preview not available. Click extract to process the document.
          </p>
        ) : (
          <p className="mt-8 text-center text-sm text-slate-400">
            Select HTML, PDF, DOCX, or Markdown to preview
          </p>
        )}
      </div>
    </div>
  );
}
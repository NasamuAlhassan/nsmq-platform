"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ExtractedQuestion } from "@/lib/ai-extract";
import { detectImportFormat, SUPPORTED_IMPORT_ACCEPT } from "@/lib/ai-extract";

const EXTRACT_TIMEOUT_MS = 120_000;

function formatLabel(file: File): string {
  const format = detectImportFormat(file.name, file.type);
  if (format === "html") return "HTML";
  if (format === "pdf") return "PDF";
  if (format === "docx") return "Word";
  if (format === "md") return "Markdown";
  return "file";
}

export function PdfUploadPanel() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractStatus, setExtractStatus] = useState<string | null>(null);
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
    setExtractStatus(null);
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
    setExtractStatus("Reading file…");

    const formData = new FormData();
    formData.append("file", file);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), EXTRACT_TIMEOUT_MS);

    try {
      setExtractStatus("Extracting questions (usually under 60s)…");

      const res = await fetch("/api/admin/questions/extract", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Could not extract questions from this file.");
        return;
      }

      const questions = data.questions as ExtractedQuestion[];
      if (questions.length === 0) {
        setError("No questions were found. Try a different file or add questions manually.");
        return;
      }

      sessionStorage.setItem(
        "nsmq-import-questions",
        JSON.stringify({ questions, fileName: file.name })
      );
      router.push("/admin/questions/import/review");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError(
          "Extraction took too long. Try a smaller file, set GROQ_API_KEY or GEMINI_API_KEY in .env.local, and restart the server."
        );
      } else {
        setError("Extraction failed. Check your API key and try again.");
      }
    } finally {
      clearTimeout(timeoutId);
      setExtracting(false);
      setExtractStatus(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center sm:p-8">
          <p className="text-sm font-medium text-nsmq-navy">Upload document</p>
          <p className="mt-1 text-xs text-slate-500">
            PDF, Word, HTML, or Markdown — extraction usually finishes within a minute
          </p>
          <input
            type="file"
            accept={SUPPORTED_IMPORT_ACCEPT}
            onChange={handleFileChange}
            className="mt-5 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-nsmq-navy file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-nsmq-navy/90"
          />
        </div>

        {file && (
          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting}
            className="btn-gold w-full py-3 disabled:opacity-50"
          >
            {extracting ? "Working…" : `Extract from ${formatLabel(file)}`}
          </button>
        )}

        {extractStatus && (
          <p className="text-center text-sm text-slate-600">{extractStatus}</p>
        )}

        {error && (
          <div className="space-y-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-nsmq-error">
            <p>{error}</p>
            <Link
              href="/admin/questions/new"
              className="inline-block font-medium text-nsmq-navy hover:underline"
            >
              Add questions manually instead
            </Link>
          </div>
        )}
      </div>

      <div className="card p-4">
        <p className="text-sm font-medium text-slate-700">Preview</p>
        {previewUrl && (fileFormat === "pdf" || fileFormat === "html") ? (
          <iframe
            src={previewUrl}
            title="File preview"
            className="mt-3 h-[min(480px,50vh)] w-full rounded-lg border border-slate-200"
          />
        ) : textPreview ? (
          <pre className="mt-3 max-h-[min(480px,50vh)] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            {textPreview}
            {textPreview.length >= 8000 ? "\n\n…" : ""}
          </pre>
        ) : file && fileFormat === "docx" ? (
          <p className="mt-8 text-center text-sm text-slate-400">
            Word files are processed on upload. Click extract to continue.
          </p>
        ) : (
          <p className="mt-8 text-center text-sm text-slate-400">
            Choose a file to see a preview
          </p>
        )}
      </div>
    </div>
  );
}
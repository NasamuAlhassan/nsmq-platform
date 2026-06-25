import mammoth from "mammoth";
import { truncateDocumentText } from "@/lib/ai-extract/truncate";

export type ImportFormat = "pdf" | "html" | "md" | "docx";

const EXTENSION_MAP: Record<string, ImportFormat> = {
  pdf: "pdf",
  html: "html",
  htm: "html",
  md: "md",
  markdown: "md",
  docx: "docx",
};

const MIME_MAP: Record<string, ImportFormat> = {
  "application/pdf": "pdf",
  "text/html": "html",
  "text/markdown": "md",
  "text/plain": "md",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

export function detectImportFormat(
  fileName: string,
  mimeType: string
): ImportFormat | null {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (EXTENSION_MAP[ext]) return EXTENSION_MAP[ext];
  if (MIME_MAP[mimeType]) return MIME_MAP[mimeType];
  return null;
}

export type GeminiContentPart =
  | { inlineData: { mimeType: string; data: string } }
  | { text: string };

/**
 * Extract plain text from a PDF using unpdf — a pure-JS, serverless-safe
 * pdf.js build with no native dependencies. Loaded lazily so non-PDF imports
 * never pay the cost of initializing pdf.js (and so the heavy module is only
 * pulled into the function bundle when a PDF is actually processed).
 */
async function pdfToText(buffer: Buffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n") : text;
}

export async function prepareGeminiContent(
  buffer: Buffer,
  format: ImportFormat,
  fileName: string
): Promise<GeminiContentPart[]> {
  switch (format) {
    case "pdf":
      // Gemini reads PDFs natively (including scanned/image pages), so send
      // the raw bytes rather than pre-extracting text.
      return [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: buffer.toString("base64"),
          },
        },
      ];

    case "html":
      return [
        {
          text: `Source file: ${fileName} (HTML with LaTeX math)\n\n${buffer.toString("utf8")}`,
        },
      ];

    case "md":
      return [
        {
          text: `Source file: ${fileName} (Markdown with LaTeX math)\n\n${buffer.toString("utf8")}`,
        },
      ];

    case "docx": {
      const result = await mammoth.convertToHtml({ buffer });
      return [
        {
          text: `Source file: ${fileName} (Word document converted to HTML)\n\n${result.value}`,
        },
      ];
    }
  }
}

function finalizeText(fileName: string, label: string, body: string): string {
  return truncateDocumentText(
    `Source file: ${fileName} (${label})\n\n${body}`
  );
}

export async function prepareTextContent(
  buffer: Buffer,
  format: ImportFormat,
  fileName: string
): Promise<string> {
  switch (format) {
    case "pdf": {
      const text = (await pdfToText(buffer)).trim();
      if (!text) {
        throw new Error(
          "Could not read any text from this PDF — it may be scanned or image-only. " +
            "Try exporting it as HTML, DOCX, or Markdown, or switch AI_EXTRACT_PROVIDER to gemini (which can read images)."
        );
      }
      return finalizeText(fileName, "PDF text", text);
    }

    case "html":
      return finalizeText(fileName, "HTML with LaTeX math", buffer.toString("utf8"));

    case "md":
      return finalizeText(fileName, "Markdown with LaTeX math", buffer.toString("utf8"));

    case "docx": {
      const result = await mammoth.convertToHtml({ buffer });
      return finalizeText(fileName, "Word document converted to HTML", result.value);
    }
  }
}

export const SUPPORTED_IMPORT_EXTENSIONS = [
  ".html",
  ".htm",
  ".pdf",
  ".docx",
  ".md",
  ".markdown",
];

export const SUPPORTED_IMPORT_ACCEPT =
  ".html,.htm,.pdf,.docx,.md,.markdown,application/pdf,text/html,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

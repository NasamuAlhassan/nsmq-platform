import { resolveExtractProvider } from "@/lib/ai-extract/errors";
import { extractWithGemini } from "@/lib/ai-extract/providers/gemini";
import { extractWithGroq } from "@/lib/ai-extract/providers/groq";

export type { ExtractedQuestion } from "@/lib/ai-extract/prompt";
export type { ImportFormat } from "@/lib/ai-extract/prepare-import";
export {
  detectImportFormat,
  SUPPORTED_IMPORT_ACCEPT,
  SUPPORTED_IMPORT_EXTENSIONS,
} from "@/lib/ai-extract/prepare-import";

export async function extractQuestionsFromFile(
  buffer: Buffer,
  fileName: string,
  mimeType: string
) {
  const provider = resolveExtractProvider();
  if (provider === "gemini") {
    return extractWithGemini(buffer, fileName, mimeType);
  }
  return extractWithGroq(buffer, fileName, mimeType);
}

/** @deprecated Use extractQuestionsFromFile */
export async function extractQuestionsFromPdf(pdfBuffer: Buffer) {
  return extractQuestionsFromFile(pdfBuffer, "upload.pdf", "application/pdf");
}
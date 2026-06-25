import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  EXTRACTION_PROMPT,
  parseExtractionJson,
  type ExtractedQuestion,
} from "@/lib/ai-extract/prompt";
import {
  detectImportFormat,
  prepareGeminiContent,
  type GeminiContentPart,
} from "@/lib/ai-extract/prepare-import";
import {
  isRetryableRateLimitError,
  retryDelayMs,
  validateGeminiApiKey,
} from "@/lib/ai-extract/errors";
import { withTimeout } from "@/lib/ai-extract/timeout";

const EXTRACT_TIMEOUT_MS = 120_000;

const DEFAULT_MODEL_CHAIN = [
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
];

function modelChain(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim();
  const chain = preferred
    ? [preferred, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== preferred)]
    : DEFAULT_MODEL_CHAIN;
  return Array.from(new Set(chain));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithModel(
  apiKey: string,
  modelName: string,
  contentParts: GeminiContentPart[]
): Promise<ExtractedQuestion[]> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: modelName });

  const result = await withTimeout(
    model.generateContent([...contentParts, { text: EXTRACTION_PROMPT }]),
    EXTRACT_TIMEOUT_MS,
    `Gemini (${modelName})`
  );

  const text = result.response.text();
  return parseExtractionJson(text);
}

export async function extractWithGemini(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ExtractedQuestion[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  const keyError = validateGeminiApiKey(apiKey);
  if (keyError) {
    throw new Error(keyError);
  }

  const format = detectImportFormat(fileName, mimeType);
  if (!format) {
    throw new Error(
      "Unsupported file type. Use HTML, PDF, DOCX, or Markdown (.md)."
    );
  }

  const contentParts = await prepareGeminiContent(buffer, format, fileName);
  const models = modelChain();
  const errors: string[] = [];

  for (const modelName of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const questions = await generateWithModel(
          apiKey!,
          modelName,
          contentParts
        );
        if (questions.length > 0) {
          return questions;
        }
        errors.push(`${modelName}: returned no questions`);
        break;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`${modelName}: ${message.slice(0, 120)}`);

        if (isRetryableRateLimitError(err) && attempt === 0) {
          await sleep(retryDelayMs(err));
          continue;
        }
        break;
      }
    }
  }

  throw new Error(errors[errors.length - 1] ?? "All Gemini models failed");
}
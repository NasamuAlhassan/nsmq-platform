import Groq from "groq-sdk";
import {
  EXTRACTION_PROMPT,
  parseExtractionJson,
  type ExtractedQuestion,
} from "@/lib/ai-extract/prompt";
import {
  detectImportFormat,
  prepareTextContent,
} from "@/lib/ai-extract/prepare-import";
import {
  isRetryableRateLimitError,
  retryDelayMs,
  validateGroqApiKey,
} from "@/lib/ai-extract/errors";
import { withTimeout } from "@/lib/ai-extract/timeout";

const EXTRACT_TIMEOUT_MS = 90_000;

const DEFAULT_MODEL_CHAIN = [
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
];

function modelChain(): string[] {
  const preferred = process.env.GROQ_MODEL?.trim();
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
  documentText: string
): Promise<ExtractedQuestion[]> {
  const client = new Groq({ apiKey });

  const completion = await withTimeout(
    client.chat.completions.create({
      model: modelName,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: `${documentText}\n\n${EXTRACTION_PROMPT}`,
        },
      ],
    }),
    EXTRACT_TIMEOUT_MS,
    `Groq (${modelName})`
  );

  const text = completion.choices[0]?.message?.content ?? "";
  return parseExtractionJson(text);
}

export async function extractWithGroq(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ExtractedQuestion[]> {
  const apiKey = process.env.GROQ_API_KEY;
  const keyError = validateGroqApiKey(apiKey);
  if (keyError) {
    throw new Error(keyError);
  }

  const format = detectImportFormat(fileName, mimeType);
  if (!format) {
    throw new Error(
      "Unsupported file type. Use HTML, PDF, DOCX, or Markdown (.md)."
    );
  }

  const documentText = await prepareTextContent(buffer, format, fileName);
  const models = modelChain();
  const errors: string[] = [];

  for (const modelName of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const questions = await generateWithModel(apiKey!, modelName, documentText);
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

  throw new Error(errors[errors.length - 1] ?? "All Groq models failed");
}
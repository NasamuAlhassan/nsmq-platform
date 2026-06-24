import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  isRetryableQuotaError,
  retryDelayMs,
  validateGeminiApiKey,
} from "@/lib/gemini/errors";
import {
  detectImportFormat,
  prepareGeminiContent,
  type GeminiContentPart,
  type ImportFormat,
} from "@/lib/gemini/prepare-import";
import type { RoundType, Subject } from "@/types/database";

export interface ExtractedQuestion {
  body: string;
  answer: string;
  subject: Subject;
  round_type: RoundType;
  time_limit: 10 | 30;
  clues: string[] | null;
}

const EXTRACTION_PROMPT = `You are extracting quiz questions from an NSMQ (National Science and Maths Quiz) practice document (PDF, HTML, Markdown, or Word).

Return ONLY valid JSON (no markdown fences) with this shape:
{
  "questions": [
    {
      "body": "question text with LaTeX like $H_2O$ or $\\frac{1}{2}$",
      "answer": "correct answer",
      "subject": "biology" | "chemistry" | "physics" | "maths",
      "round_type": "fundamentals" | "speed_race" | "potd" | "true_false" | "riddles",
      "time_limit": 10 or 30,
      "clues": ["clue 1", "clue 2"] or null
    }
  ]
}

Rules:
- Use LaTeX in body/answer for math and chemistry (wrap inline math in $...$).
- subject must be one of: biology, chemistry, physics, maths.
- round_type must be one of: fundamentals, speed_race, potd, true_false, riddles.
- time_limit: 10 for quick recall / true_false non-calculation; 30 for calculations.
- For riddles, put each clue in the clues array; body can be the riddle title or first line.
- For true_false, answer must be "true" or "false" (lowercase).
- Extract every distinct question you can identify. Skip headers, page numbers, and instructions.
- If round type is unclear, infer from context (timed buzzer = speed_race, long problem = potd).
- Preserve LaTeX from the source document; do not strip math notation.`;

const DEFAULT_MODEL_CHAIN = [
  "gemini-2.0-flash-lite",
  "gemini-1.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
];

const VALID_SUBJECTS = new Set<Subject>([
  "biology",
  "chemistry",
  "physics",
  "maths",
]);

const VALID_ROUNDS = new Set<RoundType>([
  "fundamentals",
  "speed_race",
  "potd",
  "true_false",
  "riddles",
]);

function modelChain(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim();
  const chain = preferred
    ? [preferred, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== preferred)]
    : DEFAULT_MODEL_CHAIN;
  return Array.from(new Set(chain));
}

function normalizeQuestion(raw: Record<string, unknown>): ExtractedQuestion | null {
  const body = typeof raw.body === "string" ? raw.body.trim() : "";
  const answer = typeof raw.answer === "string" ? raw.answer.trim() : "";
  const subject = raw.subject as Subject;
  const round_type = raw.round_type as RoundType;
  const time_limit = raw.time_limit === 30 ? 30 : 10;

  if (!body || !answer) return null;
  if (!VALID_SUBJECTS.has(subject)) return null;
  if (!VALID_ROUNDS.has(round_type)) return null;

  let clues: string[] | null = null;
  if (Array.isArray(raw.clues)) {
    const parsed = raw.clues
      .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
      .map((c) => c.trim());
    clues = parsed.length > 0 ? parsed : null;
  }

  return { body, answer, subject, round_type, time_limit, clues };
}

function parseGeminiJson(text: string): ExtractedQuestion[] {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const parsed = JSON.parse(cleaned) as { questions?: unknown[] };
  if (!Array.isArray(parsed.questions)) {
    return [];
  }

  return parsed.questions
    .map((q) =>
      typeof q === "object" && q !== null
        ? normalizeQuestion(q as Record<string, unknown>)
        : null
    )
    .filter((q): q is ExtractedQuestion => q !== null);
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

  const result = await model.generateContent([
    ...contentParts,
    { text: EXTRACTION_PROMPT },
  ]);

  const text = result.response.text();
  return parseGeminiJson(text);
}

export async function extractQuestionsFromFile(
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

        if (isRetryableQuotaError(err) && attempt === 0) {
          await sleep(retryDelayMs(err));
          continue;
        }
        break;
      }
    }
  }

  throw new Error(errors[errors.length - 1] ?? "All Gemini models failed");
}

/** @deprecated Use extractQuestionsFromFile */
export async function extractQuestionsFromPdf(
  pdfBuffer: Buffer
): Promise<ExtractedQuestion[]> {
  return extractQuestionsFromFile(pdfBuffer, "upload.pdf", "application/pdf");
}

export type { ImportFormat };
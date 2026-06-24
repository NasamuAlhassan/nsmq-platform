import type { RoundType, Subject } from "@/types/database";

export interface ExtractedQuestion {
  body: string;
  answer: string;
  subject: Subject;
  round_type: RoundType;
  time_limit: 10 | 30;
  clues: string[] | null;
}

export const EXTRACTION_PROMPT = `You are extracting quiz questions from an NSMQ (National Science and Maths Quiz) practice document (PDF, HTML, Markdown, or Word).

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

export function parseExtractionJson(text: string): ExtractedQuestion[] {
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
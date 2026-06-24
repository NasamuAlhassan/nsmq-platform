import type { RoundType } from "@/types/database";

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function checkAnswer(
  given: string | null,
  correct: string,
  accepted?: string[] | null
): boolean {
  if (!given || !given.trim()) return false;
  const normalized = normalizeAnswer(given);
  const targets = [correct, ...(accepted ?? [])].map(normalizeAnswer);
  return targets.includes(normalized);
}

export function scoreTrueFalse(isCorrect: boolean, skipped: boolean): number {
  if (skipped) return 0;
  return isCorrect ? 2 : -1;
}

export function scoreRiddle(isCorrect: boolean, clueIndex: number): number {
  if (!isCorrect) return 0;
  if (clueIndex <= 0) return 5;
  if (clueIndex === 1) return 4;
  return 3;
}

export function potdTimeLimitSeconds(): number {
  return 240;
}

export type StudentQuestion = {
  id: string;
  round_type: RoundType;
  subject: string;
  body: string;
  time_limit: number;
  clues: string[] | null;
  round_order: number;
};
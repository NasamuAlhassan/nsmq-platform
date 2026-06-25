export type ExtractProvider = "groq" | "gemini";

export function resolveExtractProvider(): ExtractProvider {
  const raw = process.env.AI_EXTRACT_PROVIDER?.trim().toLowerCase();
  if (raw === "gemini") return "gemini";
  return "groq";
}

export function validateGroqApiKey(apiKey: string | undefined): string | null {
  if (!apiKey?.trim()) {
    return "GROQ_API_KEY is not set in .env.local";
  }
  if (!apiKey.startsWith("gsk_")) {
    return (
      "GROQ_API_KEY does not look like a Groq key (expected gsk_...). " +
      "Create one at https://console.groq.com/keys"
    );
  }
  return null;
}

export function isLikelyGeminiApiKey(apiKey: string): boolean {
  const trimmed = apiKey.trim();
  return (
    trimmed.startsWith("AIza") ||
    trimmed.startsWith("AQ.") ||
    trimmed.startsWith("AQ")
  );
}

export function validateGeminiApiKey(apiKey: string | undefined): string | null {
  if (!apiKey?.trim()) {
    return "GEMINI_API_KEY is not set in .env.local";
  }
  if (!isLikelyGeminiApiKey(apiKey)) {
    return (
      "GEMINI_API_KEY format not recognized. Create one at https://aistudio.google.com/apikey " +
      "(usually starts with AIza... or AQ...)."
    );
  }
  return null;
}

export function isRetryableRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes("429") ||
    raw.includes("quota") ||
    raw.includes("Quota exceeded") ||
    raw.includes("rate limit")
  );
}

export function retryDelayMs(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retry in ([\d.]+)s/i);
  if (match) return Math.ceil(Number(match[1]) * 1000) + 500;
  return 10_000;
}

export function formatExtractError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const provider = resolveExtractProvider();

  if (raw.includes("429") || raw.includes("quota") || raw.includes("rate limit")) {
    if (provider === "groq") {
      return (
        "Groq API rate limit hit." +
        " Wait a moment and try again, or set AI_EXTRACT_PROVIDER=gemini with a GEMINI_API_KEY. " +
        "You can also add questions manually via Question Bank → New question."
      );
    }
    return (
      "Gemini API quota exceeded." +
      " Get a fresh key at https://aistudio.google.com/apikey or switch to Groq (AI_EXTRACT_PROVIDER=groq). " +
      "You can also add questions manually via Question Bank → New question."
    );
  }

  if (raw.includes("GROQ_API_KEY")) return raw;
  if (raw.includes("GEMINI_API_KEY")) return raw;
  if (raw.includes("API key not valid") || raw.includes("API_KEY_INVALID")) {
    return provider === "groq"
      ? "Invalid GROQ_API_KEY. Create one at https://console.groq.com/keys (starts with gsk_...)."
      : "Invalid GEMINI_API_KEY. Create one at https://aistudio.google.com/apikey (AIza... or AQ...).";
  }

  if (raw.length > 300) {
    return raw.slice(0, 280) + "…";
  }

  return raw;
}

/** @deprecated Use formatExtractError */
export function formatGeminiError(err: unknown): string {
  return formatExtractError(err);
}
export function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);

  if (raw.includes("429") || raw.includes("quota") || raw.includes("Quota exceeded")) {
    const retryMatch = raw.match(/retry in ([\d.]+)s/i);
    const retryHint = retryMatch
      ? ` Wait about ${Math.ceil(Number(retryMatch[1]))} seconds and try again.`
      : "";

    return (
      "Gemini API quota exceeded for this API key." +
      retryHint +
      " Get a fresh key at https://aistudio.google.com/apikey (must start with AIza...), " +
      "or add questions manually via Question Bank → New question."
    );
  }

  if (raw.includes("API key not valid") || raw.includes("API_KEY_INVALID")) {
    return (
      "Invalid GEMINI_API_KEY. Create one at https://aistudio.google.com/apikey " +
      "(keys start with AIza...) and add it to .env.local, then restart npm run dev."
    );
  }

  if (raw.includes("GEMINI_API_KEY")) {
    return raw;
  }

  if (raw.length > 300) {
    return raw.slice(0, 280) + "…";
  }

  return raw;
}

export function validateGeminiApiKey(apiKey: string | undefined): string | null {
  if (!apiKey?.trim()) {
    return "GEMINI_API_KEY is not set in .env.local";
  }
  if (!apiKey.startsWith("AIza")) {
    return (
      "GEMINI_API_KEY does not look like a Google AI Studio key (expected AIza...). " +
      "Create one at https://aistudio.google.com/apikey"
    );
  }
  return null;
}

export function isRetryableQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes("429") || raw.includes("Quota exceeded");
}

export function retryDelayMs(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retry in ([\d.]+)s/i);
  if (match) return Math.ceil(Number(match[1]) * 1000) + 500;
  return 20_000;
}
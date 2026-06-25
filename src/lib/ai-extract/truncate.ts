const DEFAULT_MAX_CHARS = 80_000;

export function truncateDocumentText(text: string, maxChars = DEFAULT_MAX_CHARS): string {
  if (text.length <= maxChars) return text;
  const head = text.slice(0, Math.floor(maxChars * 0.7));
  const tail = text.slice(-Math.floor(maxChars * 0.25));
  return `${head}\n\n[... document truncated for extraction ...]\n\n${tail}`;
}
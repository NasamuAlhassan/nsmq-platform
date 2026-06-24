const STUDENT_EMAIL_DOMAIN = "nsmq.student.local";

export function studentAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${STUDENT_EMAIL_DOMAIN}`;
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;

export function isValidUsername(username: string): boolean {
  const normalized = normalizeUsername(username);
  return USERNAME_PATTERN.test(normalized);
}

export function usernameValidationMessage(username: string): string | null {
  const normalized = normalizeUsername(username);
  if (normalized.length < 3) {
    return "Username must be at least 3 characters.";
  }
  if (normalized.length > 32) {
    return "Username must be at most 32 characters.";
  }
  if (!USERNAME_PATTERN.test(normalized)) {
    return "Use letters, numbers, dots, hyphens, or underscores only.";
  }
  return null;
}
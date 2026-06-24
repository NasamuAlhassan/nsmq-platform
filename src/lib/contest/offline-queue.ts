const QUEUE_KEY = "nsmq_pending_responses";

export type QueuedResponse = {
  questionId: string;
  answerGiven: string | null;
  clueIndex: number | null;
  questionShownAt: string;
  answeredAt: string;
  idempotencyKey: string;
};

export function getPendingResponses(): QueuedResponse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedResponse[]) : [];
  } catch {
    return [];
  }
}

export function queueResponse(item: QueuedResponse) {
  const existing = getPendingResponses();
  const filtered = existing.filter(
    (r) => r.idempotencyKey !== item.idempotencyKey
  );
  filtered.push(item);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(filtered));
}

export function removeQueuedResponse(idempotencyKey: string) {
  const filtered = getPendingResponses().filter(
    (r) => r.idempotencyKey !== idempotencyKey
  );
  localStorage.setItem(QUEUE_KEY, JSON.stringify(filtered));
}

export async function flushPendingResponses(
  submitFn: (item: QueuedResponse) => Promise<boolean>
): Promise<number> {
  const pending = getPendingResponses();
  let flushed = 0;

  for (const item of pending) {
    const ok = await submitFn(item);
    if (ok) {
      removeQueuedResponse(item.idempotencyKey);
      flushed++;
    }
  }

  return flushed;
}
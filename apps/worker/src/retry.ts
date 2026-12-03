// Retries for temporary API trouble (overload, rate limit, server error) with growing pauses.

const TEMPORARY = new Set([429, 500, 502, 503, 504]);

/** HTTP status from an SDK error (Gemini's ApiError has `.status`), or from the JSON in its message. */
export function errorStatus(e: unknown): number | undefined {
  if (e && typeof e === "object" && "status" in e && typeof e.status === "number") return e.status;
  const m = String(e instanceof Error ? e.message : e).match(/"code"\s*:\s*(\d{3})/);
  return m ? Number(m[1]) : undefined;
}

export const isTemporary = (e: unknown) => {
  const s = errorStatus(e);
  return s !== undefined && TEMPORARY.has(s);
};

export type RetryOpts = { attempts?: number; baseMs?: number; sleep?: (ms: number) => Promise<void>; onRetry?: (e: unknown, waitMs: number, attempt: number) => void };

export async function withRetry<T>(fn: () => Promise<T>, o: RetryOpts = {}): Promise<T> {
  const attempts = o.attempts ?? 4;
  const sleep = o.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts || !isTemporary(e)) throw e;
      const wait = (o.baseMs ?? 2000) * 2 ** (i - 1) * (0.8 + Math.random() * 0.4);
      o.onRetry?.(e, wait, i);
      await sleep(wait);
    }
  }
}

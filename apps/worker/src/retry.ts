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

/** Error for a call that never answered; status 504 so withRetry treats it as temporary. */
export class TimeoutError extends Error {
  readonly status = 504;
  constructor(what: string, ms: number) {
    super(`${what} did not answer in ${Math.round(ms / 1000)}s`);
  }
}

/** Rejects if `p` does not settle in `ms`. The timer also keeps Node alive while waiting: a request whose connection was
 *  dropped silently (antivirus, router, VPN) otherwise leaves a promise nothing can settle, and Node exits with code 13. */
export function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new TimeoutError(what, ms)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

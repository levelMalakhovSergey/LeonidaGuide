// Daily message limits for the public chat: per visitor (hashed IP) and for the whole site,
// so a bot or a viral day cannot run up the Claude bill.
import { createHash } from "node:crypto";

export type Counter = (day: string, key: string) => Promise<number>; // increments, returns the new count

export const today = () => new Date().toISOString().slice(0, 10);

/** The raw IP never leaves this function; the key changes every day. */
export const visitorKey = (ip: string, day: string, salt: string) => createHash("sha256").update(`${ip}|${day}|${salt}`).digest("hex").slice(0, 32);

export function memoryCounter(): Counter {
  const m = new Map<string, number>();
  return async (day, key) => {
    const k = `${day}|${key}`;
    const n = (m.get(k) ?? 0) + 1;
    m.set(k, n);
    return n;
  };
}

export async function checkLimits(count: Counter, ip: string, o: { perVisitor: number; global: number; salt: string; day?: string }) {
  const day = o.day ?? today();
  const mine = await count(day, visitorKey(ip, day, o.salt));
  if (mine > o.perVisitor) return { ok: false as const, reason: "visitor" as const };
  const all = await count(day, "global");
  if (all > o.global) return { ok: false as const, reason: "global" as const };
  return { ok: true as const };
}

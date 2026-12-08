// POST /api/chat — the site's AI helper. Body: { locale, messages: [{ role, content }] } → { reply }.
import { locales } from "@leonida/shared";
import { z } from "zod";
import { checkLimits } from "@/lib/chat/limit";
import { runChat } from "@/lib/chat/run";
import { search } from "@/lib/chat/search";
import { chatClaude, chatConfig, chatCounter, searchIndex } from "@/lib/chat/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const body = z.object({
  locale: z.enum(locales),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(600) }))
    .min(1).max(12)
    .refine((m) => m[m.length - 1]?.role === "user", "last message must be from the user"),
});

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const claude = chatClaude();
  if (!claude) return Response.json({ error: "unavailable" }, { status: 503 });

  const cfg = chatConfig();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const limit = await checkLimits(chatCounter(), ip, cfg).catch((e) => { console.error("[chat] limit", e); return { ok: true as const }; });
  if (!limit.ok) return Response.json({ error: "limit", reason: limit.reason }, { status: 429 });

  const { locale, messages } = parsed.data;
  try {
    const items = await searchIndex();
    const { reply } = await runChat({ claude, model: cfg.model, locale, messages, search: (q, kind) => search(items, q, locale, { kind }) });
    return Response.json({ reply });
  } catch (e) {
    console.error("[chat]", e);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}

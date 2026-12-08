import { describe, expect, it, vi } from "vitest";
import { checkLimits, memoryCounter, visitorKey } from "@/lib/chat/limit";
import { onlyInternalLinks, runChat, type ClaudeLike } from "@/lib/chat/run";
import { guideItems, pointItems, search } from "@/lib/chat/search";
import { finds } from "@/lib/finds";
import { guides } from "@/lib/data";
import { pointHref } from "@/lib/points";

const items = [...guideItems(guides), ...pointItems(finds, pointHref)];

describe("search", () => {
  it("finds map points by words in any language and links them with the locale", () => {
    const hits = search(items, "бигфут skunk ape", "ru");
    expect(hits[0]?.url).toMatch(/^\/ru\/secrets\//);
    expect(hits[0]?.title).toMatch(/Скунсовая обезьяна/);
    expect(hits.some((h) => /lighthouse/i.test(h.url))).toBe(false); // "ape" must not match "Cape…"
  });

  it("matches word forms by prefix and can be limited to guides", () => {
    const hits = search(items, "машины", "en", { kind: "guide" });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.kind === "guide" && h.url.startsWith("/en/guide/"))).toBe(true);
  });

  it("returns nothing for an empty or unrelated query", () => {
    expect(search(items, "  ", "en")).toEqual([]);
    expect(search(items, "zzqqxx", "en")).toEqual([]);
  });
});

describe("limits", () => {
  it("hashes the visitor (no raw IP) and stops after the daily limit", async () => {
    expect(visitorKey("1.2.3.4", "2026-12-03", "s")).not.toContain("1.2.3.4");
    const count = memoryCounter();
    const o = { perVisitor: 2, global: 100, salt: "s", day: "2026-12-03" };
    expect((await checkLimits(count, "1.2.3.4", o)).ok).toBe(true);
    expect((await checkLimits(count, "1.2.3.4", o)).ok).toBe(true);
    expect(await checkLimits(count, "1.2.3.4", o)).toEqual({ ok: false, reason: "visitor" });
    expect((await checkLimits(count, "5.6.7.8", o)).ok).toBe(true);
  });

  it("has a site-wide cap", async () => {
    const count = memoryCounter();
    const o = { perVisitor: 10, global: 1, salt: "s", day: "2026-12-03" };
    expect((await checkLimits(count, "a", o)).ok).toBe(true);
    expect(await checkLimits(count, "b", o)).toEqual({ ok: false, reason: "global" });
  });
});

describe("runChat", () => {
  const usage = { input_tokens: 10, output_tokens: 5 };
  it("searches through the tool, then answers with links to what it found", async () => {
    const create = vi.fn()
      .mockResolvedValueOnce({ stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "search_site", input: { query: "bigfoot" } }] })
      .mockResolvedValueOnce({ stop_reason: "end_turn", usage, content: [{ type: "text", text: "Вот: [Бигфут](/ru/secrets/skunk-ape-bigfoot) и [чужой сайт](https://evil.example)" }] });
    const searchFn = vi.fn(() => [{ kind: "map" as const, url: "/ru/secrets/skunk-ape-bigfoot", title: "Бигфут", summary: "…" }]);
    const r = await runChat({ claude: { messages: { create } } as unknown as ClaudeLike, model: "m", locale: "ru", messages: [{ role: "user", content: "где бигфут" }], search: searchFn });
    expect(searchFn).toHaveBeenCalledWith("bigfoot", undefined);
    expect(r.reply).toBe("Вот: [Бигфут](/ru/secrets/skunk-ape-bigfoot) и чужой сайт");
    expect(r.searches).toBe(1);
    // the tool result is passed back to the model
    const second = create.mock.calls[1]![0] as { messages: { role: string; content: unknown }[] };
    expect(JSON.stringify(second.messages.at(-1))).toContain("skunk-ape-bigfoot");
  });

  it("stops offering the tool after a few rounds", async () => {
    const loop = { stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t", name: "search_site", input: { query: "x" } }] };
    const create = vi.fn().mockResolvedValueOnce(loop).mockResolvedValueOnce(loop).mockResolvedValueOnce({ stop_reason: "end_turn", usage, content: [{ type: "text", text: "Ничего не нашёл." }] });
    const r = await runChat({ claude: { messages: { create } } as unknown as ClaudeLike, model: "m", locale: "ru", messages: [{ role: "user", content: "?" }], search: () => [], maxToolRounds: 2 });
    expect(r.reply).toBe("Ничего не нашёл.");
    expect((create.mock.calls[2]![0] as { tool_choice?: unknown }).tool_choice).toEqual({ type: "none" });
  });

  it("keeps only links to our own pages", () => {
    expect(onlyInternalLinks("[a](/en/map) [b](//x.com) [c](javascript:alert) [d](https://x.com/ru/a)")).toBe("[a](/en/map) b c d");
  });
});

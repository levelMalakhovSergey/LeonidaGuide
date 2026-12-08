// One chat turn: Claude may call search_site a few times, then answers with links to what it found.
import type Anthropic from "@anthropic-ai/sdk";
import type { Locale } from "@leonida/shared";
import { z } from "zod";
import { chatSystemPrompt } from "./prompt";
import type { SearchHit } from "./search";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ClaudeLike = Pick<Anthropic, "messages">;
export type SearchFn = (query: string, kind?: "guide" | "map") => SearchHit[];

const TOOLS: Anthropic.Tool[] = [{
  name: "search_site",
  description: "Search Leonida Guide's published guides and map points (secrets, rare cars, weapons, robberies, places). Returns up to 6 results with title, summary and url. Query in any language; short keywords work best (e.g. 'free supercar', 'bigfoot', 'ufo Port Gellhorn').",
  input_schema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Keywords to look for." },
      kind: { type: "string", enum: ["guide", "map"], description: "Only guides or only map points. Omit for both." },
    },
    required: ["query"],
  },
}];

const toolInput = z.object({ query: z.string().max(200), kind: z.enum(["guide", "map"]).optional() });

/** Keeps only links to our own pages, so a reply can never send visitors elsewhere. */
export function onlyInternalLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label: string, url: string) => (/^\/(ru|en|pl)(\/|$)/.test(url) ? m : label));
}

export async function runChat(o: {
  claude: ClaudeLike; model: string; locale: Locale; messages: ChatMessage[]; search: SearchFn; maxToolRounds?: number;
}): Promise<{ reply: string; tokens: number; searches: number }> {
  const convo: Anthropic.MessageParam[] = o.messages.map((m) => ({ role: m.role, content: m.content }));
  let tokens = 0, searches = 0;
  for (let round = 0; ; round++) {
    const res = await o.claude.messages.create({
      model: o.model, max_tokens: 700, system: chatSystemPrompt(o.locale), messages: convo,
      tools: TOOLS, ...(round >= (o.maxToolRounds ?? 3) ? { tool_choice: { type: "none" as const } } : {}),
    });
    tokens += res.usage.input_tokens + res.usage.output_tokens;
    const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || !calls.length) {
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
      return { reply: onlyInternalLinks(text), tokens, searches };
    }
    convo.push({ role: "assistant", content: res.content });
    convo.push({
      role: "user",
      content: calls.map((c) => {
        const input = toolInput.safeParse(c.input);
        searches++;
        const hits = input.success ? o.search(input.data.query, input.data.kind) : [];
        return { type: "tool_result" as const, tool_use_id: c.id, content: JSON.stringify(input.success ? { results: hits } : { error: "bad input" }) };
      }),
    });
  }
}

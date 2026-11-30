// Prompts live in /prompts as versioned markdown files. Bump the version (new file) when changing a prompt,
// so sources processed with the old one can be found and re-run (sources.prompt_version).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PROMPTS = { analyze: "analyze.v1", generate: "generate.v1" } as const;
export const promptVersion = `${PROMPTS.analyze}+${PROMPTS.generate}`;

export function loadPrompt(name: string, vars: Record<string, string> = {}): string {
  const text = readFileSync(fileURLToPath(new URL(`../prompts/${name}.md`, import.meta.url)), "utf8");
  return text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => {
    if (!(k in vars)) throw new Error(`Prompt ${name} needs {{${k}}}`);
    return vars[k]!;
  });
}

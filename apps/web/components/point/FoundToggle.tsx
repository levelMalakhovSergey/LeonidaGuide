"use client";
import { useTranslations } from "next-intl";
import { useFound } from "@/lib/found";

export function FoundToggle({ id }: { id: string }) {
  const tr = useTranslations("map");
  const { found, toggle } = useFound();
  const done = found.has(id);
  return (
    <button type="button" aria-pressed={done} onClick={() => toggle(id)}
      className={`h-11 w-full rounded-xl border px-4 text-sm font-semibold transition-colors ${done ? "border-palm/60 bg-palm/10 text-palm" : "border-line hover:border-aqua"}`}>
      {done ? `✓ ${tr("found")} · ${tr("unmark")}` : tr("markFound")}
    </button>
  );
}

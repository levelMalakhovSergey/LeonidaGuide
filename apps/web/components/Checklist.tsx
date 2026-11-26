"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { checklist, t } from "@/lib/data";

const KEY = "leonida-checklist-v1";

export function Checklist() {
  const tr = useTranslations("checklist");
  const locale = useLocale();
  const [done, setDone] = useState<Record<string, number>>({});

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* storage unavailable */ }
  }, []);
  const save = (next: Record<string, number>) => {
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  const total = checklist.reduce((s, g) => s + g.total, 0);
  const got = checklist.reduce((s, g) => s + (done[g.id] ?? 0), 0);
  const pct = Math.round((got / total) * 100);

  return (
    <div className="flex flex-col gap-6">
      <div className="sign flex flex-col gap-3 p-5">
        <div className="flex items-end justify-between">
          <span className="font-semibold">{tr("progress")}</span>
          <span className="font-display text-4xl font-black text-palm">{pct}%</span>
        </div>
        <div className="h-3 rounded-full bg-night"><div className="h-3 rounded-full bg-palm transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {checklist.map((g) => {
          const n = done[g.id] ?? 0;
          const set = (v: number) => save({ ...done, [g.id]: Math.max(0, Math.min(g.total, v)) });
          return (
            <li key={g.id} className="sign flex flex-col gap-3 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{t(g.name, locale)}</span>
                <span className="whitespace-nowrap text-sm text-mist"><b className="text-sand">{n}</b> {tr("of", { total: g.total })}</span>
              </div>
              <div className="h-2 rounded-full bg-night"><div className="h-2 rounded-full bg-aqua" style={{ width: `${(n / g.total) * 100}%` }} /></div>
              <div className="flex gap-2">
                <button type="button" onClick={() => set(n - 1)} aria-label="−1" className="h-11 w-11 rounded-lg border border-line text-lg hover:border-aqua">−</button>
                <button type="button" onClick={() => set(n + 1)} aria-label="+1" className="h-11 w-11 rounded-lg border border-line text-lg hover:border-aqua">+</button>
                <button type="button" onClick={() => set(g.total)} className="h-11 rounded-lg border border-line px-3 text-sm hover:border-palm">100%</button>
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => save({})} className="h-11 w-fit rounded-xl border border-line px-4 text-sm text-mist hover:border-flamingo hover:text-flamingo">{tr("reset")}</button>
    </div>
  );
}

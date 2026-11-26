"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { categories, t } from "@/lib/data";
import { HeroSearch } from "./HeroSearch";
import { Icon } from "./Icon";

type Mode = "search" | "sections";
const KEY = "leonida-hero-mode";

// Hero content with a switch: search box or the guide sections. The choice is remembered per browser.
export function HeroPanel({ popular, counts }: { popular: string[]; counts: Record<string, number> }) {
  const tr = useTranslations("home");
  const locale = useLocale();
  const [mode, setMode] = useState<Mode>("search");

  useEffect(() => {
    try { const m = localStorage.getItem(KEY); if (m === "search" || m === "sections") setMode(m); } catch { /* storage unavailable */ }
  }, []);
  const choose = (m: Mode) => {
    setMode(m);
    try { localStorage.setItem(KEY, m); } catch { /* storage unavailable */ }
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div role="radiogroup" aria-label={tr("modeLabel")} className="flex w-fit rounded-full border border-white/20 bg-night/60 p-1 backdrop-blur">
        {(["search", "sections"] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => choose(m)}
            className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors ${mode === m ? "bg-aqua text-night" : "text-sand hover:text-aqua"}`}>
            <Icon name={m === "search" ? "search" : "collectibles"} size={16} />
            {m === "search" ? tr("modeSearch") : tr("modeSections")}
          </button>
        ))}
      </div>

      <div key={mode} className="hero-swap flex flex-col gap-6">
        {mode === "search" ? (
          <>
            <h1 className="neon-pink max-w-[14ch] text-[clamp(36px,6.4vw,72px)] font-black">{tr("title")}</h1>
            <p className="max-w-[52ch] text-[17px] text-sand/90">{tr("subtitle")}</p>
            <HeroSearch popular={popular} />
          </>
        ) : (
          <>
            <h1 className="neon-aqua max-w-[16ch] text-[clamp(32px,5vw,56px)] font-black">{tr("sectionsTitle")}</h1>
            <p className="max-w-[52ch] text-[17px] text-sand/90">{tr("sectionsSubtitle")}</p>
            <ul className="grid max-w-[720px] grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/guides/${c.slug}`}
                    className="flex h-full items-center gap-3 rounded-xl border border-white/15 bg-night/65 p-3 backdrop-blur transition-colors hover:border-[var(--c)]"
                    style={{ ["--c" as string]: c.hue[0] }}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg" style={{ background: `${c.hue[0]}22`, color: c.hue[0] }}>
                      <Icon name={c.slug} size={22} />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold leading-tight">{t(c.name, locale)}</span>
                      <span className="text-xs text-mist">{tr("guidesCount", { count: counts[c.slug] ?? 0 })}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

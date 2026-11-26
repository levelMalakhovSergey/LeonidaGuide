"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Icon } from "./Icon";

export function HeroSearch({ popular }: { popular: string[] }) {
  const t = useTranslations("home");
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (value: string) => router.push({ pathname: "/search", query: value ? { q: value } : {} });
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-3">
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(q.trim()); }}
        className="flex h-14 items-center gap-2 rounded-2xl border border-white/15 bg-night/70 pl-4 pr-1.5 backdrop-blur focus-within:border-aqua">
        <Icon name="search" className="text-mist" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchPlaceholder")}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-sand placeholder:text-mist/80 focus:outline-none" />
        <button type="submit" className="h-11 rounded-xl bg-flamingo px-5 font-bold text-night hover:bg-[#ff5c9f]">{t("searchCta")}</button>
      </form>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-sand/80">{t("popular")}:</span>
        {popular.map((p) => (
          <button key={p} type="button" onClick={() => go(p)}
            className="rounded-full border border-white/20 bg-night/50 px-3 py-1.5 text-sand hover:border-aqua hover:text-aqua">{p}</button>
        ))}
      </div>
    </div>
  );
}

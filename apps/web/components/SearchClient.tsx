"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { t, type Guide } from "@/lib/data";
import { GuideCardClient } from "./GuideCardClient";
import { Icon } from "./Icon";

// Search over the published guides passed from the server. Later: Postgres full-text search (search_vector).
export function SearchClient({ guides }: { guides: Guide[] }) {
  const tr = useTranslations("search");
  const locale = useLocale();
  const [q, setQ] = useState("");

  useEffect(() => {
    setQ(new URLSearchParams(window.location.search).get("q") ?? "");
  }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return guides.filter((g) => `${t(g.title, locale)} ${t(g.summary, locale)} ${g.slug}`.toLowerCase().includes(needle));
  }, [q, locale, guides]);

  return (
    <div className="flex flex-col gap-6">
      <label className="flex h-14 items-center gap-3 rounded-2xl border border-line bg-panel px-4 focus-within:border-aqua">
        <Icon name="search" className="text-mist" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("placeholder")}
          className="h-full min-w-0 flex-1 bg-transparent text-base focus:outline-none" />
      </label>
      {!q.trim() ? (
        <p className="text-mist">{tr("hint")}</p>
      ) : results.length === 0 ? (
        <p className="text-mist">{tr("empty", { q })}</p>
      ) : (
        <>
          <p role="status" className="text-sm text-mist">{tr("results", { count: results.length })}</p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((g) => <GuideCardClient key={g.slug} guide={g} />)}
          </div>
        </>
      )}
    </div>
  );
}

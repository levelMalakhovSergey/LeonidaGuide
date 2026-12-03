"use client";
import { postStatuses, type PostStatus } from "@leonida/shared";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { queueRowSchema, type QueueRow } from "@/lib/admin/schema";
import { supabase } from "@/lib/supabase";

const SELECT = "id, slug, status, created_at, cover_image_url, categories(slug), post_translations(locale, title, summary), post_sources(is_primary, sources(author_name, url))";

/** Moderation queue: one tab per status, newest first. */
export function Queue() {
  const t = useTranslations("admin");
  const format = useFormatter();
  const [tab, setTab] = useState<PostStatus>("draft");
  const [rows, setRows] = useState<QueueRow[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<PostStatus, number>>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (status: PostStatus) => {
    setRows(null);
    setError(null);
    const sb = supabase();
    const [list, ...heads] = await Promise.all([
      sb.from("posts").select(SELECT).eq("status", status).order("created_at", { ascending: false }).limit(100),
      ...postStatuses.map((s) => sb.from("posts").select("id", { count: "exact", head: true }).eq("status", s)),
    ]);
    if (list.error) return setError(list.error.message);
    setRows(queueRowSchema.array().parse(list.data));
    setCounts(Object.fromEntries(postStatuses.map((s, i) => [s, heads[i]?.count ?? 0])));
  }, []);

  useEffect(() => { void load(tab); }, [tab, load]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <div role="tablist" aria-label={t("title")} className="mb-6 flex flex-wrap gap-2">
        {postStatuses.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={tab === s} onClick={() => setTab(s)}
            className={`h-10 rounded-xl border px-4 text-sm font-semibold ${tab === s ? "border-aqua bg-aqua/10 text-aqua" : "border-line text-mist hover:text-sand"}`}>
            {t(`status.${s}`)} <span className="ml-1 opacity-70">{counts[s] ?? "·"}</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-flamingo">{t("error", { message: error })}</p>}
      {!rows && !error && <p className="text-mist">{t("loading")}</p>}
      {rows && rows.length === 0 && <p className="text-mist">{tab === "draft" ? t("emptyDraft") : t("emptyQueue")}</p>}

      {rows && rows.length > 0 && (
        <ul className="grid gap-3">
          {rows.map((r) => {
            const ru = r.post_translations.find((x) => x.locale === "ru") ?? r.post_translations[0];
            const primary = r.post_sources.find((s) => s.is_primary)?.sources ?? r.post_sources[0]?.sources;
            return (
              <li key={r.id}>
                <a href={`/admin/post/?id=${r.id}`} className="flex gap-4 rounded-2xl border border-line bg-panel p-3 hover:border-aqua">
                  {r.cover_image_url
                    ? <img src={r.cover_image_url} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover sm:w-40" />
                    : <div className="h-24 w-24 shrink-0 rounded-xl bg-night sm:w-40" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-mist">
                      {r.categories?.slug} · {format.dateTime(new Date(r.created_at), { dateStyle: "medium", timeStyle: "short" })} · {t("sources", { count: r.post_sources.length })}
                    </p>
                    <p className="mt-1 font-semibold">{ru?.title ?? r.slug}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-sand/80">{ru?.summary}</p>
                    {primary?.author_name && <p className="mt-1 text-xs text-mist">{t("author")}: {primary.author_name}</p>}
                  </div>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

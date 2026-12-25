"use client";
import { guidePointTypeByCategory, locales, type CategorySlug, type Locale, type PostStatus } from "@leonida/shared";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { categoryRowSchema, fmtSec, postFormSchema, postRowSchema, toForm, type PostForm, type PostRow } from "@/lib/admin/schema";
import { supabase } from "@/lib/supabase";
import type { MapPointType } from "@/lib/data";
import { regionAt } from "@/lib/regions";
import dynamic from "next/dynamic";
import type { PickedLocation } from "./LocationPicker";

// Leaflet touches `window`, so the picker loads only in the browser.
const LocationPicker = dynamic(() => import("./LocationPicker").then((m) => m.LocationPicker), { ssr: false });

/** Map point type suggested for a new point, by the guide's category (same rule the worker uses). */
const typeForCategory = (slug: string | undefined): MapPointType =>
  ((slug && guidePointTypeByCategory[slug as CategorySlug]) ?? "easter-eggs") as MapPointType;
const locationStatus = (s: PostStatus) => (s === "published" ? "published" : s === "rejected" ? "hidden" : "draft");

const SELECT = "id, slug, status, created_at, category_id, topic_key, cover_image_url, published_at, " +
  "post_translations(locale, title, summary, steps), " +
  "post_sources(is_primary, sources(url, external_id, platform, author_name, author_url, title, description, analysis))";

type Category = { id: number; name: string };

/** Which moderation buttons make sense for each status. */
const ACTIONS: Record<PostStatus, PostStatus[]> = {
  draft: ["approved", "published", "rejected"],
  approved: ["published", "rejected", "draft"],
  published: ["draft", "rejected"],
  rejected: ["draft"],
};
const ACTION_LABEL: Record<PostStatus, "approve" | "publish" | "reject" | "toDraft"> = {
  approved: "approve", published: "publish", rejected: "reject", draft: "toDraft",
};

export function PostEditor({ id, userId }: { id: string; userId: string }) {
  const t = useTranslations("admin");
  const [post, setPost] = useState<PostRow | null>(null);
  const [form, setForm] = useState<PostForm | null>(null);
  const [saved, setSaved] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [lang, setLang] = useState<Locale>("ru");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [missing, setMissing] = useState(false);
  const [videoAt, setVideoAt] = useState<{ sec: number; n: number } | null>(null);
  const [loc, setLoc] = useState<PickedLocation | null>(null);
  const [savedLoc, setSavedLoc] = useState("null");
  const [locId, setLocId] = useState<string | null>(null);
  /** The worker placed the point by a place name from the video; cleared once an admin saves it. */
  const [autoPlaced, setAutoPlaced] = useState<string | null>(null);
  const [catSlugs, setCatSlugs] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    const sb = supabase();
    const [p, c, l] = await Promise.all([
      sb.from("posts").select(SELECT).eq("id", id).maybeSingle(),
      sb.from("categories").select("id, slug, sort_order, category_translations(locale, name)").order("sort_order"),
      sb.from("map_locations").select("id, type, x, y, radius_m, auto_placed").eq("post_id", id).maybeSingle(),
    ]);
    if (l.data) {
      const row = l.data as { id: string; type: MapPointType; x: number; y: number; radius_m: number | null; auto_placed: string | null };
      const v: PickedLocation = { type: row.type, x: row.x, y: row.y, radiusM: row.radius_m };
      setLoc(v); setSavedLoc(JSON.stringify(v)); setLocId(row.id); setAutoPlaced(row.auto_placed);
    }
    if (p.error || !p.data) { setMissing(true); return; }
    const row = postRowSchema.parse(p.data);
    setPost(row);
    const f = toForm(row);
    setForm(f);
    setSaved(JSON.stringify(f));
    const cats = categoryRowSchema.array().parse(c.data ?? []);
    setCatSlugs(Object.fromEntries(cats.map((x) => [x.id, x.slug])));
    setCategories(cats.map((x) => ({
      id: x.id, name: x.category_translations.find((n) => n.locale === "ru")?.name ?? x.slug,
    })));
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  // An auto-placed point counts as unsaved, so "Save" confirms it.
  const dirty = form !== null && (JSON.stringify(form) !== saved || JSON.stringify(loc) !== savedLoc || (autoPlaced !== null && loc !== null));
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const primary = useMemo(() => {
    const ps = post?.post_sources ?? [];
    return (ps.find((s) => s.is_primary) ?? ps[0])?.sources ?? null;
  }, [post]);

  if (missing) return <main className="mx-auto max-w-6xl px-4 py-6 text-flamingo">{t("notFound")}</main>;
  if (!post || !form) return <main className="mx-auto max-w-6xl px-4 py-6 text-mist">{t("loading")}</main>;

  const tr = form.translations[lang];
  const setTr = (patch: Partial<PostForm["translations"][Locale]>) =>
    setForm({ ...form, translations: { ...form.translations, [lang]: { ...tr, ...patch } } });
  const setStep = (i: number, text: string) => setTr({ steps: tr.steps.map((s, j) => (j === i ? { ...s, text } : s)) });
  const moveStep = (i: number, d: -1 | 1) => {
    const steps = [...tr.steps];
    const [s] = steps.splice(i, 1);
    steps.splice(i + d, 0, s!);
    setTr({ steps });
  };

  /** Validates and writes the form. Returns false (and shows why) when it cannot. */
  async function save(): Promise<boolean> {
    const parsed = postFormSchema.safeParse(form);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((i) => i.path.slice(0, 3).join(".")))].join(", ");
      setMsg({ kind: "error", text: t("invalid", { fields }) });
      return false;
    }
    const f = parsed.data;
    const sb = supabase();
    const up = await sb.from("posts").update({ slug: f.slug, category_id: f.categoryId }).eq("id", id);
    if (up.error) {
      setMsg({ kind: "error", text: up.error.code === "23505" ? t("slugTaken") : t("error", { message: up.error.message }) });
      return false;
    }
    const tx = await sb.from("post_translations").upsert(
      locales.map((l) => ({ post_id: id, locale: l, title: f.translations[l].title, summary: f.translations[l].summary, steps: f.translations[l].steps })),
      { onConflict: "post_id,locale" },
    );
    if (tx.error) { setMsg({ kind: "error", text: t("error", { message: tx.error.message }) }); return false; }

    // The guide's point on the public map: one row per post, its status follows the post.
    if (loc) {
      const pointId = locId ?? `p-${id}`;
      const { error } = await sb.from("map_locations").upsert({
        id: pointId, slug: f.slug, type: loc.type, region: regionAt(loc.x, loc.y), x: loc.x, y: loc.y, radius_m: loc.radiusM,
        title: Object.fromEntries(locales.map((l) => [l, f.translations[l].title])),
        text: Object.fromEntries(locales.map((l) => [l, f.translations[l].summary])),
        sources: post!.post_sources.flatMap((s) => (s.sources ? [s.sources.url] : [])),
        post_id: id, status: locationStatus(post!.status), auto_placed: null,
      }, { onConflict: "id" });
      if (error) { setMsg({ kind: "error", text: t("error", { message: error.message }) }); return false; }
      setLocId(pointId);
      setAutoPlaced(null);
    } else if (locId) {
      const { error } = await sb.from("map_locations").delete().eq("id", locId);
      if (error) { setMsg({ kind: "error", text: t("error", { message: error.message }) }); return false; }
      setLocId(null);
      setAutoPlaced(null);
    }
    setSavedLoc(JSON.stringify(loc));
    setForm(f);
    setSaved(JSON.stringify(f));
    setMsg({ kind: "ok", text: t("saved") });
    return true;
  }

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setMsg(null);
    try { await fn(); } finally { setBusy(false); }
  }

  async function setStatus(status: PostStatus) {
    if (dirty && !(await save())) return;
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status, reviewed_by: userId, reviewed_at: now };
    if (status === "published") patch.published_at = post!.published_at ?? now;
    const { error } = await supabase().from("posts").update(patch).eq("id", id);
    if (error) return setMsg({ kind: "error", text: t("error", { message: error.message }) });
    const lp = await supabase().from("map_locations").update({ status: locationStatus(status) }).eq("post_id", id);
    if (lp.error) return setMsg({ kind: "error", text: t("error", { message: lp.error.message }) });
    setPost({ ...post!, status, published_at: (patch.published_at as string | undefined) ?? post!.published_at });
    setMsg({ kind: "ok", text: t(`status.${status}`) });
  }

  const a = primary?.analysis;
  const startAt = videoAt?.sec ?? a?.bestFrameSec ?? 0;
  const seek = (sec: number) => setVideoAt((v) => ({ sec, n: (v?.n ?? 0) + 1 }));
  const input = "w-full rounded-xl border border-line bg-panel px-3 py-2 text-sand outline-none focus:border-aqua";

  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-panel px-2 py-1 text-xs text-mist">{t(`status.${post.status}`)}</span>
          {dirty && <span className="text-xs text-sunset">{t("unsaved")}</span>}
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            {t("slug")}
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.trim() })} className={input} spellCheck={false} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t("category")}
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} className={`${input} h-[42px]`}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        <div role="tablist" aria-label="Language" className="mb-3 flex gap-2">
          {locales.map((l) => (
            <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)}
              className={`h-9 w-14 rounded-lg border text-sm font-semibold uppercase ${lang === l ? "border-aqua text-aqua" : "border-line text-mist"}`}>{l}</button>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            {t("titleField")} <span className="text-xs text-mist">{tr.title.length}/90</span>
            <input lang={lang} value={tr.title} onChange={(e) => setTr({ title: e.target.value })} className={`${input} text-lg font-semibold`} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t("summaryField")} <span className="text-xs text-mist">{tr.summary.length}/300</span>
            <textarea lang={lang} rows={3} value={tr.summary} onChange={(e) => setTr({ summary: e.target.value })} className={input} />
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm">{t("steps")}</legend>
            <ol className="flex flex-col gap-2">
              {tr.steps.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-2 w-6 shrink-0 text-right text-sm text-mist">{i + 1}.</span>
                  <div className="flex-1">
                    <textarea lang={lang} rows={2} value={s.text} onChange={(e) => setStep(i, e.target.value)} className={input} aria-label={`${t("steps")} ${i + 1}`} />
                    {s.videoSec !== undefined && (
                      <button type="button" onClick={() => seek(s.videoSec!)} className="text-xs text-aqua hover:underline">▶ {fmtSec(s.videoSec)}</button>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button type="button" disabled={i === 0} onClick={() => moveStep(i, -1)} aria-label={t("moveUp")} className="h-7 w-7 rounded-md border border-line text-xs disabled:opacity-30">↑</button>
                    <button type="button" disabled={i === tr.steps.length - 1} onClick={() => moveStep(i, 1)} aria-label={t("moveDown")} className="h-7 w-7 rounded-md border border-line text-xs disabled:opacity-30">↓</button>
                    <button type="button" onClick={() => setTr({ steps: tr.steps.filter((_, j) => j !== i) })} aria-label={t("removeStep", { n: i + 1 })} className="h-7 w-7 rounded-md border border-line text-xs hover:border-flamingo hover:text-flamingo">✕</button>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setTr({ steps: [...tr.steps, { text: "" }] })} className="self-start rounded-lg border border-line px-3 py-1.5 text-sm hover:border-aqua">{t("addStep")}</button>
          </fieldset>

          <section className="mt-2 flex flex-col gap-2">
            <h2 className="text-sm">{t("mapTitle")}</h2>
            {autoPlaced && loc && (
              <p role="status" className="rounded-xl border border-sunset/60 bg-sunset/10 px-3 py-2 text-sm text-sand">{t("autoPlaced", { place: autoPlaced })}</p>
            )}
            <LocationPicker value={loc} onChange={setLoc} defaultType={typeForCategory(catSlugs[form.categoryId])} />
          </section>
        </div>

        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-2 border-t border-line bg-night/95 py-3 backdrop-blur">
          <button type="button" disabled={busy || !dirty} onClick={() => run(save)}
            className="h-10 rounded-xl bg-sand px-5 font-semibold text-night hover:bg-aqua disabled:opacity-40">{busy ? t("saving") : t("save")}</button>
          {ACTIONS[post.status].map((s) => (
            <button key={s} type="button" disabled={busy} onClick={() => run(() => setStatus(s))}
              className={`h-10 rounded-xl border px-4 text-sm font-semibold disabled:opacity-40 ${
                s === "rejected" ? "border-flamingo/60 text-flamingo hover:bg-flamingo/10" : s === "published" ? "border-palm/60 text-palm hover:bg-palm/10" : "border-line hover:border-aqua"}`}>
              {t(ACTION_LABEL[s])}
            </button>
          ))}
          {msg && <p role={msg.kind === "error" ? "alert" : "status"} className={`text-sm ${msg.kind === "error" ? "text-flamingo" : "text-palm"}`}>{msg.text}</p>}
        </div>
        {ACTIONS[post.status].includes("published") && <p className="mt-2 text-xs text-mist">{t("publishHint")}</p>}
      </section>

      <aside className="flex flex-col gap-4">
        {primary?.platform === "youtube" && (
          <section>
            <h2 className="mb-2 font-semibold">{t("video")}</h2>
            <div className="mx-auto aspect-[9/16] max-h-[560px] overflow-hidden rounded-2xl border border-line bg-black">
              <iframe key={videoAt?.n ?? 0} src={`https://www.youtube-nocookie.com/embed/${primary.external_id}?rel=0${startAt ? `&start=${Math.floor(startAt)}` : ""}${videoAt ? "&autoplay=1" : ""}`} title={primary.title ?? t("video")}
                className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
            </div>
            <p className="mt-2 text-xs text-mist">
              {t("author")}: {primary.author_url ? <a href={primary.author_url} target="_blank" rel="noopener noreferrer" className="underline">{primary.author_name}</a> : primary.author_name}
              {" · "}<a href={primary.url} target="_blank" rel="noopener noreferrer" className="underline">{t("source")}</a>
              {post.post_sources.length > 1 && <> · {t("sources", { count: post.post_sources.length })}</>}
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-line bg-panel p-4 text-sm">
          <h2 className="mb-2 font-semibold">{t("report")}</h2>
          {!a ? <p className="text-mist">{t("noReport")}</p> : (
            <>
              {a.summary && <p className="mb-2">{a.summary}</p>}
              {a.gameEvidence && <p className="mb-2 text-mist"><span className="text-sand">{t("evidence")}:</span> {a.gameEvidence}</p>}
              {typeof a.bestFrameSec === "number" && (
                <p className="mb-2 text-mist"><span className="text-sand">{t("bestFrame")}:</span>{" "}
                  <button type="button" onClick={() => seek(a.bestFrameSec!)} className="text-aqua hover:underline">▶ {fmtSec(a.bestFrameSec)}</button></p>
              )}
              {a.confidence !== undefined && <p className="mb-2 text-mist"><span className="text-sand">{t("confidence")}:</span> {Math.round(a.confidence * 100)}%</p>}
              {a.steps && a.steps.length > 0 && (
                <ol className="flex flex-col gap-1">
                  {a.steps.map((s, i) => (
                    <li key={i}><button type="button" onClick={() => seek(s.startSec)} className="text-aqua hover:underline">{fmtSec(s.startSec)}</button> {s.action}</li>
                  ))}
                </ol>
              )}
            </>
          )}
        </section>
      </aside>
    </main>
  );
}

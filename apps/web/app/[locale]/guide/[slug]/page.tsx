import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { GuideCover } from "@/components/GuideCover";
import { GuideCard } from "@/components/GuideCard";
import { Icon } from "@/components/Icon";
import { OutdatedButton } from "@/components/OutdatedButton";
import { categoryBySlug, formatViews, guideBySlug, guides, t } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const g = guideBySlug(slug);
  return g ? { title: t(g.title, locale), description: t(g.summary, locale) } : {};
}

export default async function GuidePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const g = guideBySlug(slug);
  if (!g) notFound();
  const tr = await getTranslations("guide");
  const nav = await getTranslations("nav");
  const cat = categoryBySlug(g.category)!;
  const related = guides.filter((o) => o.category === g.category && o.slug !== g.slug).concat(guides.filter((o) => o.category !== g.category)).slice(0, 3);
  const platformName = (p: string) => (p === "youtube" ? "YouTube" : "TikTok");

  // Structured data so Google can show the steps directly in search results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t(g.title, locale),
    description: t(g.summary, locale),
    totalTime: `PT${g.minutes}M`,
    step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: t(s, locale) })),
  };

  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-4 text-sm text-mist" aria-label="Breadcrumb">
        <Link href="/guides" className="hover:text-aqua">{nav("guides")}</Link> /{" "}
        <Link href={`/guides/${cat.slug}`} className="hover:text-aqua" style={{ color: cat.hue[0] }}>{t(cat.name, locale)}</Link>
      </nav>

      <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h1 className="mb-4 text-[clamp(28px,4.2vw,46px)] font-bold">{t(g.title, locale)}</h1>
          <p className="mb-6 max-w-[62ch] text-lg text-sand/90">{t(g.summary, locale)}</p>
          <dl className="mb-8 flex flex-wrap gap-3">
            {[
              [tr("difficulty"), tr(`diff${g.difficulty}`)],
              [tr("time"), tr("minutes", { n: g.minutes })],
              ...(g.chapter ? [[nav("story"), tr("chapter", { n: g.chapter })]] : []),
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line bg-panel px-4 py-2">
                <dt className="text-xs text-mist">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <GuideCover category={g.category} seed={g.slug} className="mb-10 aspect-[21/9] rounded-2xl" />

          <h2 className="mb-5 text-2xl font-bold">{tr("steps")}</h2>
          <ol className="flex flex-col gap-4">
            {g.steps.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-flamingo font-display font-bold text-night">{i + 1}</span>
                <p className="pt-1.5 text-[17px]">{t(s, locale)}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap gap-3">
            {g.mapPoint && (
              <Link href={{ pathname: "/map", query: { point: g.mapPoint } }} className="inline-flex h-11 items-center gap-2 rounded-xl border border-aqua px-4 font-semibold text-aqua hover:bg-aqua hover:text-night">
                <Icon name="map" size={18} />{tr("onMap")}
              </Link>
            )}
            <OutdatedButton />
          </div>
        </div>

        <aside className="flex flex-col gap-4" aria-label={tr("source")}>
          <h2 className="text-lg font-bold">{tr("source")}</h2>
          {g.sources.map((s) => (
            <div key={s.handle} className="sign overflow-hidden">
              {/* Facade: shows a cover first, loads the real player only on click (phase 1 wires the embed). */}
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group relative block aspect-[16/10] w-full overflow-hidden">
                <span className="absolute inset-0"><GuideCover category={g.category} seed={s.handle} className="h-full w-full" /></span>
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full bg-night/70 text-sand ring-2 ring-sand/60 transition group-hover:bg-flamingo group-hover:text-night">
                    <Icon name="play" size={28} />
                  </span>
                </span>
                <span className="absolute bottom-3 left-3 rounded-md bg-night/80 px-2 py-1 text-xs font-bold">{platformName(s.platform)}</span>
              </a>
              <div className="p-4">
                <p className="text-sm text-mist">{tr("basedOn")}</p>
                <p className="font-semibold">{s.author} <span className="font-normal text-mist">{s.handle}</span></p>
                <p className="text-sm text-mist">{tr("views", { n: formatViews(s.views) })}</p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-aqua hover:underline">
                  {tr("openOn", { platform: platformName(s.platform) })}
                </a>
              </div>
            </div>
          ))}
        </aside>
      </article>

      <section className="mt-16" aria-labelledby="related">
        <h2 id="related" className="mb-5 text-2xl font-bold">{tr("related")}</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((r) => <GuideCard key={r.slug} guide={r} />)}
        </div>
      </section>
    </Shell>
  );
}

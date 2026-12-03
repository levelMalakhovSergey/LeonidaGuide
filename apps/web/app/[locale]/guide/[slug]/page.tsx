import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { GuideCard } from "@/components/GuideCard";
import { Icon } from "@/components/Icon";
import { OutdatedButton } from "@/components/OutdatedButton";
import { VideoFacade } from "@/components/VideoFacade";
import { StepMoment, VideoMomentProvider } from "@/components/VideoMoment";
import { VehicleArt } from "@/components/VehicleArt";
import { categoryBySlug, formatViews, t, vehicleBySlug } from "@/lib/data";
import { getGuide, getGuides } from "@/lib/content";

// Guides published after the build are rendered on first visit, then cached and refreshed every minute.
export const revalidate = 60;
export async function generateStaticParams() {
  return (await getGuides()).map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const g = await getGuide(slug);
  return g ? { title: t(g.title, locale), description: t(g.summary, locale) } : {};
}

export default async function GuidePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const guides = await getGuides();
  const g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  const tr = await getTranslations("guide");
  const tv = await getTranslations("vehicles");
  const nav = await getTranslations("nav");
  const cat = categoryBySlug(g.category)!;
  const vehicle = g.vehicle ? vehicleBySlug(g.vehicle) : undefined;
  const [main, ...more] = g.sources;
  const nf = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const related = guides.filter((o) => o.category === g.category && o.slug !== g.slug).concat(guides.filter((o) => o.category !== g.category)).slice(0, 3);
  const platformName = (p: string) => (p === "youtube" ? "YouTube" : "TikTok");

  // Structured data so Google can show the steps directly in search results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t(g.title, locale),
    description: t(g.summary, locale),
    ...(g.minutes ? { totalTime: `PT${g.minutes}M` } : {}),
    step: g.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: t(s, locale) })),
  };

  const SourceCredit = ({ s }: { s: typeof main }) => (
    <div className="p-4">
      <p className="text-sm text-mist">{tr("basedOn")}</p>
      <p className="font-semibold">{s.author} <span className="font-normal text-mist">{s.handle}</span></p>
      {s.views !== undefined && <p className="text-sm text-mist">{tr("views", { n: formatViews(s.views) })}</p>}
      <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-aqua hover:underline">
        {tr("openOn", { platform: platformName(s.platform) })}
      </a>
    </div>
  );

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
              ...(g.difficulty ? [[tr("difficulty"), tr(`diff${g.difficulty}`)]] : []),
              ...(g.minutes ? [[tr("time"), tr("minutes", { n: g.minutes })]] : []),
              ...(g.chapter ? [[nav("story"), tr("chapter", { n: g.chapter })]] : []),
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line bg-panel px-4 py-2">
                <dt className="text-xs text-mist">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <VideoMomentProvider startSec={main.platform === "youtube" ? g.bestFrameSec : undefined}>
          <section id="guide-video" aria-label={tr("video")} className="mb-10 overflow-hidden rounded-2xl border border-line bg-panel">
            <VideoFacade source={main} category={g.category} moment />
            {main.author === "Rockstar Games" && <p className="px-4 pt-3 text-sm text-sunset">{tr("demoVideo")}</p>}
          </section>

          <h2 className="mb-5 text-2xl font-bold">{tr("steps")}</h2>
          <ol className="flex flex-col gap-4">
            {g.steps.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-flamingo font-display font-bold text-night">{i + 1}</span>
                <p className="pt-1.5 text-[17px]">
                  {t(s, locale)}
                  {main.platform === "youtube" && typeof g.stepSec?.[i] === "number" && <StepMoment sec={g.stepSec[i]!} label={tr("watchStep")} />}
                </p>
              </li>
            ))}
          </ol>
          </VideoMomentProvider>

          {g.images && g.images.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-bold">{tr("screenshots")}</h2>
              <div className="grid grid-cols-2 gap-3">
                {g.images.map((img) => (
                  <figure key={img.src} className="overflow-hidden rounded-xl border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.src} alt={t(img.alt, locale)} loading="lazy" className="aspect-video w-full object-cover" />
                    {img.credit && <figcaption className="px-3 py-2 text-xs text-mist">{img.credit}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {vehicle && (
            <section className="sign mt-10 grid overflow-hidden sm:grid-cols-[1.2fr_1fr]">
              <VehicleArt vehicle={vehicle} label={vehicle.photo ? undefined : tv("photoSoon")} className="aspect-[16/9] sm:aspect-auto sm:min-h-[200px]" />
              <div className="flex flex-col gap-2 p-5">
                <p className="text-sm text-mist">{tr("vehicle")}</p>
                <h2 className="font-display text-xl font-bold">{vehicle.name}</h2>
                <p className="text-sm text-mist">{tv("like")}: {vehicle.like} · {t(vehicle.klass, locale)}</p>
                <div className="mt-2 flex justify-between text-sm"><span className="text-mist">{tv("speed")}</span><b className="whitespace-nowrap">{tv("kmh", { n: vehicle.speed })}</b></div>
                <div className="flex justify-between text-sm"><span className="text-mist">{tv("price")}</span><b className="whitespace-nowrap">{nf.format(vehicle.price)}</b></div>
              </div>
            </section>
          )}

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
          <div className="sign overflow-hidden"><SourceCredit s={main} /></div>
          {more.map((s) => (
            <div key={s.handle} className="sign overflow-hidden">
              <VideoFacade source={s} category={g.category} />
              <SourceCredit s={s} />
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

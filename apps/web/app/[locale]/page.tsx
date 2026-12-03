import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Sunset } from "@/components/Sunset";
import { HeroPanel } from "@/components/HeroPanel";
import { Shell } from "@/components/Shell";
import { GuideCard } from "@/components/GuideCard";
import { Icon } from "@/components/Icon";
import { categories, chapters, mapPoints, mapPointTypes, t } from "@/lib/data";
import { getGuides } from "@/lib/content";

export const revalidate = 60; // re-read published guides from Supabase at most once a minute
import { PREVIEW, gameToBoxFraction } from "@/lib/map-config";

const popular: Record<string, string[]> = {
  ru: ["Adder", "деньги", "НЛО", "ракушки"],
  en: ["Adder", "money", "UFO", "shells"],
  pl: ["Adder", "pieniądze", "UFO", "muszle"],
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("home");
  const ts = await getTranslations("story");
  const guides = await getGuides();
  const latest = [...guides].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 6);
  const counts = Object.fromEntries(categories.map((c) => [c.slug, guides.filter((g) => g.category === c.slug).length]));
  const colorOf = Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color]));

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Sunset className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/80 via-night/30 to-transparent" />
        <div className="mx-auto flex min-h-[min(82vh,660px)] max-w-[1100px] flex-col justify-center gap-6 px-6 py-16">
          <HeroPanel popular={popular[locale] ?? popular.ru} counts={counts} />
        </div>
      </section>

      <Shell>
        <section aria-labelledby="latest" className="mb-14">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="latest" className="text-[clamp(24px,3vw,32px)] font-bold">{tr("latest")}</h2>
            <Link href="/guides" className="text-sm font-semibold text-aqua hover:underline">{(await getTranslations("nav"))("allGuides")}</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((g) => <GuideCard key={g.slug} guide={g} />)}
          </div>
        </section>

        <section aria-labelledby="sections" className="mb-14">
          <h2 id="sections" className="mb-5 text-[clamp(24px,3vw,32px)] font-bold">{tr("sections")}</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {categories.map((c) => (
              <Link key={c.slug} href={`/guides/${c.slug}`} className="sign flex flex-col gap-2 p-4">
                <Icon name={c.slug} size={28} className="" />
                <span className="font-display text-[15px] font-bold" style={{ color: c.hue[0] }}>{t(c.name, locale)}</span>
                <span className="text-sm text-mist">{t(c.blurb, locale)}</span>
                <span className="mt-auto pt-1 text-sm text-sand/70">{tr("guidesCount", { count: guides.filter((g) => g.category === c.slug).length })}</span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="story" className="mb-14">
          <h2 id="story" className="mb-5 text-[clamp(24px,3vw,32px)] font-bold">{tr("story")}</h2>
          <ol className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
            {chapters.map((c) => (
              <li key={c.n} className="w-[230px] shrink-0 snap-start">
                <Link href={`/story/${c.n}`} className="sign flex h-full flex-col gap-2 p-4">
                  <span className="font-display text-[40px] font-black leading-none text-sunset">{c.n}</span>
                  <span className="text-sm font-semibold text-mist">{ts("chapter", { n: c.n })}</span>
                  <span className="text-[15px]">{t(c.summary, locale)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="map" className="sign grid overflow-hidden md:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
            <h2 id="map" className="text-[clamp(24px,3vw,32px)] font-bold">{tr("mapTitle")}</h2>
            <p className="text-mist">{tr("mapText")}</p>
            <Link href="/map" className="inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-aqua px-5 font-bold text-night hover:bg-[#6ff0ee]">
              <Icon name="map" size={18} />{tr("mapCta")}
            </Link>
          </div>
          <div className="relative flex h-[420px] w-full items-center justify-center overflow-hidden" style={{ background: "#2f90b0" }}>
            <div className="relative aspect-[680/880] h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={PREVIEW.src} alt="" className="absolute inset-0 h-full w-full" />
              {mapPoints.map((p) => {
                const f = gameToBoxFraction(p.x, p.y, PREVIEW.box);
                return (
                  <span key={p.id} aria-hidden="true" className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-night"
                    style={{ left: `${f.left * 100}%`, top: `${f.top * 100}%`, background: colorOf[p.type] }} />
                );
              })}
            </div>
            <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer"
              className="absolute bottom-0 right-0 rounded-tl-lg bg-night/75 px-2 py-0.5 text-[11px] text-mist hover:text-aqua">
              Map: GTADB.ORG (CC BY 4.0)
            </a>
          </div>
        </section>
      </Shell>
    </>
  );
}

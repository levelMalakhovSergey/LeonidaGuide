import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Sunset } from "@/components/Sunset";
import { HeroSearch } from "@/components/HeroSearch";
import { Shell } from "@/components/Shell";
import { GuideCard } from "@/components/GuideCard";
import { MapArt } from "@/components/MapArt";
import { Icon } from "@/components/Icon";
import { categories, chapters, guides, mapPoints, mapPointTypes, t } from "@/lib/data";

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
  const latest = [...guides].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 6);
  const colorOf = Object.fromEntries(mapPointTypes.map((m) => [m.type, m.color]));

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Sunset className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/80 via-night/30 to-transparent" />
        <div className="mx-auto flex min-h-[min(82vh,660px)] max-w-[1100px] flex-col justify-center gap-6 px-6 py-16">
          <h1 className="neon-pink max-w-[14ch] text-[clamp(36px,6.4vw,72px)] font-black">{tr("title")}</h1>
          <p className="max-w-[52ch] text-[17px] text-sand/90">{tr("subtitle")}</p>
          <HeroSearch popular={popular[locale] ?? popular.ru} />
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
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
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
          <div className="aspect-square max-h-[420px] w-full md:aspect-auto md:h-[420px]">
            <MapArt labels={false}>
              {mapPoints.map((p) => (
                <circle key={p.id} cx={p.x} cy={p.y} r="12" fill={colorOf[p.type]} stroke="#140a26" strokeWidth="4" />
              ))}
            </MapArt>
          </div>
        </section>
      </Shell>
    </>
  );
}

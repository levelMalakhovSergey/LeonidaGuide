import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Shell } from "@/components/Shell";
import { GuideCard } from "@/components/GuideCard";
import { guideBySlug, mapPointTypes, t, type MapPoint } from "@/lib/data";
import { sourceHost } from "@/lib/finds";
import { gtadbUrl } from "@/lib/places";
import { hasOwnText, nearbyPoints, placeKindText, pointBySlug, pointHref, pointSlugs, type PointSection } from "@/lib/points";
import { regionBySlug } from "@/lib/regions";
import { workshops } from "@/lib/workshops";
import { FoundToggle } from "./FoundToggle";
import { MiniMap } from "./MiniMap";

// Shared by every /[locale]/<section>/[slug] route: each route file only names its section.
type Props = { params: Promise<{ locale: string; slug: string }> };

export const pointStaticParams = (section: PointSection) => () => pointSlugs(section).map((slug) => ({ slug }));

const typeInfo = (p: MapPoint) => mapPointTypes.find((m) => m.type === p.type)!;

function description(p: MapPoint, locale: string) {
  if (p.find) return t(p.find.text, locale);
  const kind = placeKindText(p);
  return kind ? t(kind, locale) : undefined;
}

export const pointMetadata = (section: PointSection) => async ({ params }: Props): Promise<Metadata> => {
  const { locale, slug } = await params;
  const p = pointBySlug(section, slug);
  if (!p) return {};
  const tr = await getTranslations({ locale, namespace: "point" });
  const region = regionBySlug(p.region);
  const title = t(p.title, locale);
  return {
    title,
    description: description(p, locale) ?? tr("metaFallback", { title, type: t(typeInfo(p).name, locale), region: region ? t(region.name, locale) : "" }),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/${section}/${slug}/`])) },
    // Pages with nothing but a name and an area would read as thin content: keep them out of search until they get a text.
    robots: hasOwnText(p) ? undefined : { index: false, follow: true },
  };
};

export const pointPage = (section: PointSection) => async function PointRoute({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = pointBySlug(section, slug);
  if (!p) notFound();
  const tr = await getTranslations("point");
  const tm = await getTranslations("map");
  const nav = await getTranslations("nav");
  const info = typeInfo(p);
  const region = regionBySlug(p.region);
  const title = t(p.title, locale);
  const text = description(p, locale);
  const guide = p.guide ? guideBySlug(p.guide) : undefined;
  const g = p.gtadb;
  const shop = section === "workshops" && g ? workshops[g.id] : undefined;
  const nearby = nearbyPoints(p);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: nav("map"), item: `/${locale}/map/` },
      { "@type": "ListItem", position: 2, name: title, item: `/${locale}${pointHref(p)}/` },
    ],
  };

  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-4 text-sm text-mist" aria-label="Breadcrumb">
        <Link href="/map" className="hover:text-aqua">{nav("map")}</Link> /{" "}
        <span style={{ color: info.color }}>{t(info.name, locale)}</span>
      </nav>

      <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <h1 className="mb-4 text-[clamp(28px,4.2vw,46px)] font-bold">{title}</h1>
          <dl className="mb-6 flex flex-wrap gap-3">
            {[
              [tr("type"), t(info.name, locale)],
              ...(region ? [[tr("region"), t(region.name, locale)]] : []),
              ...(g?.area ? [[tr("area"), g.area]] : []),
              ...(p.find ? [[tr("accuracy"), tr("within", { r: p.find.r })]] : []),
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line bg-panel px-4 py-2">
                <dt className="text-xs text-mist">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          {shop?.text ? <p className="mb-6 max-w-[62ch] text-lg text-sand/90">{t(shop.text, locale)}</p>
            : text ? <p className="mb-6 max-w-[62ch] text-lg text-sand/90">{text}</p>
            : <p className="mb-6 max-w-[62ch] text-mist">{tr("noText")}</p>}

          {p.find && (
            <p className="mb-6 flex items-center gap-2 text-sm text-mist">
              <span className={`h-2 w-2 rounded-full ${p.find.status === "confirmed" ? "bg-palm" : "bg-sunset"}`} />
              {tm(p.find.status)}
            </p>
          )}

          {section === "workshops" && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">{tr("mods")}</h2>
              {shop?.mods.length ? (
                <ul className="flex flex-wrap gap-2">
                  {shop.mods.map((m) => <li key={t(m, "en")} className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm">{t(m, locale)}</li>)}
                </ul>
              ) : <p className="text-mist">{tr("modsEmpty")}</p>}
            </section>
          )}

          {g?.real && (
            <section className="mb-8">
              <h2 className="mb-2 text-xl font-bold">{tm("realWorld")}</h2>
              <p className="text-sand/90">{g.real}</p>
            </section>
          )}

          {guide && (
            <section className="mb-8">
              <h2 className="mb-3 text-xl font-bold">{tr("guide")}</h2>
              <div className="max-w-md"><GuideCard guide={guide} /></div>
            </section>
          )}

          {(p.find || g) && (
            <section className="mb-8">
              <h2 className="mb-2 text-xl font-bold">{tm("sources")}</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {p.find?.sources.map((u) => (
                  <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="text-aqua underline underline-offset-2">{sourceHost(u)}</a></li>
                ))}
                {g && <li><a href={gtadbUrl(g.id)} target="_blank" rel="noopener noreferrer" className="text-aqua underline underline-offset-2">{tm("openGtadb")}</a> <span className="text-mist">(CC BY 4.0)</span></li>}
              </ul>
              {p.find && <p className="mt-2 max-w-[62ch] text-xs text-mist">{tr("ownWords")}</p>}
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-3">
          <MiniMap x={p.x} y={p.y} type={p.type} color={info.color} radius={p.find?.r} label={tr("mapLabel", { title })} />
          <Link href={`/map?point=${encodeURIComponent(p.id)}`}
            className="flex h-11 items-center justify-center rounded-xl bg-sand px-4 text-sm font-semibold text-night hover:bg-aqua">
            {tr("openMap")}
          </Link>
          <FoundToggle id={p.id} />

          {nearby.length > 0 && (
            <section className="mt-4">
              <h2 className="mb-2 font-semibold">{tr("nearby")}</h2>
              <ul className="flex flex-col gap-1">
                {nearby.map((o) => (
                  <li key={o.id}>
                    <Link href={pointHref(o)!} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-panel">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: typeInfo(o).color }} />
                      <span className="truncate">{t(o.title, locale)}</span>
                      <span className="ml-auto shrink-0 text-xs text-mist">{t(typeInfo(o).name, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </article>
    </Shell>
  );
};

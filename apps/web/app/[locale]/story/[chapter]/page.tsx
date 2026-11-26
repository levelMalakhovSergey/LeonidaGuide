import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { MissionList } from "@/components/MissionList";
import { chapters, guideBySlug, t } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return chapters.map((c) => ({ chapter: String(c.n) }));
}

export default async function ChapterPage({ params }: { params: Promise<{ locale: string; chapter: string }> }) {
  const { locale, chapter } = await params;
  setRequestLocale(locale);
  const c = chapters.find((x) => String(x.n) === chapter);
  if (!c) notFound();
  const tr = await getTranslations("story");
  const prev = chapters.find((x) => x.n === c.n - 1);
  const next = chapters.find((x) => x.n === c.n + 1);
  const missions = c.missions.map((m) => {
    const g = m.guide ? guideBySlug(m.guide) : undefined;
    return { title: t(m.title, locale), guideSlug: g?.slug, guideTitle: g ? t(g.title, locale) : undefined };
  });
  return (
    <Shell>
      <nav className="mb-3 text-sm text-mist" aria-label="Breadcrumb">
        <Link href="/story" className="hover:text-aqua">{tr("title")}</Link> / {tr("chapter", { n: c.n })}
      </nav>
      <PageHead title={`${tr("chapter", { n: c.n })}: ${t(c.title, locale)}`} subtitle={t(c.summary, locale)} />
      <MissionList missions={missions} />
      <div className="mt-12 flex justify-between gap-4">
        {prev ? <Link href={`/story/${prev.n}`} className="sign px-5 py-3 font-semibold">← {tr("prev")}</Link> : <span />}
        {next && <Link href={`/story/${next.n}`} className="sign px-5 py-3 font-semibold">{tr("next")} →</Link>}
      </div>
    </Shell>
  );
}

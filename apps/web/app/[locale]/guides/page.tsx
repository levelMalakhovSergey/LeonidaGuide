import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { GuideCard } from "@/components/GuideCard";
import { categories, t } from "@/lib/data";
import { getGuides } from "@/lib/content";

export const revalidate = 60;

export default async function GuidesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("guides");
  const guides = await getGuides();
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")}>
        <nav className="flex flex-wrap gap-2" aria-label={tr("title")}>
          {categories.map((c) => (
            <a key={c.slug} href={`#${c.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:border-aqua" style={{ color: c.hue[0] }}>
              {t(c.name, locale)}
            </a>
          ))}
        </nav>
      </PageHead>
      {categories.map((c) => {
        const list = guides.filter((g) => g.category === c.slug);
        if (!list.length) return null;
        return (
          <section key={c.slug} id={c.slug} className="mb-12">
            <div className="mb-4 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold" style={{ color: c.hue[0] }}>{t(c.name, locale)}</h2>
              <Link href={`/guides/${c.slug}`} className="text-sm font-semibold text-aqua hover:underline">{t(c.blurb, locale)}</Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => <GuideCard key={g.slug} guide={g} />)}
            </div>
          </section>
        );
      })}
    </Shell>
  );
}

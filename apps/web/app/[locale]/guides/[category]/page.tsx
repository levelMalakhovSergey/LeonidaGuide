import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { GuideCard } from "@/components/GuideCard";
import { categories, categoryBySlug, t } from "@/lib/data";
import { getGuides } from "@/lib/content";

export const revalidate = 60;

export const dynamicParams = false;
export function generateStaticParams() {
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; category: string }> }) {
  const { locale, category } = await params;
  const c = categoryBySlug(category);
  return c ? { title: t(c.name, locale), description: t(c.blurb, locale) } : {};
}

export default async function CategoryPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  const c = categoryBySlug(category);
  if (!c) notFound();
  const nav = await getTranslations("nav");
  const list = (await getGuides()).filter((g) => g.category === c.slug);
  return (
    <Shell>
      <nav className="mb-3 text-sm text-mist" aria-label="Breadcrumb">
        <Link href="/guides" className="hover:text-aqua">{nav("guides")}</Link> / <span>{t(c.name, locale)}</span>
      </nav>
      <PageHead title={t(c.name, locale)} subtitle={t(c.blurb, locale)} />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((g) => <GuideCard key={g.slug} guide={g} />)}
      </div>
      <div className="mt-12 flex flex-wrap gap-2">
        {categories.filter((o) => o.slug !== c.slug).map((o) => (
          <Link key={o.slug} href={`/guides/${o.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:border-aqua" style={{ color: o.hue[0] }}>{t(o.name, locale)}</Link>
        ))}
      </div>
    </Shell>
  );
}

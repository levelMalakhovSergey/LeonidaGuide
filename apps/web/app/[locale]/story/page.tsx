import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { chapters, t } from "@/lib/data";

export default async function StoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("story");
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <ol className="relative flex flex-col gap-4 border-l-2 border-dashed border-sunset/50 pl-6">
        {chapters.map((c) => (
          <li key={c.n} className="relative">
            <span className="absolute -left-[37px] top-5 h-5 w-5 rounded-full border-4 border-night bg-sunset" />
            <Link href={`/story/${c.n}`} className="sign flex items-center gap-5 p-5">
              <span className="font-display text-5xl font-black text-sunset">{c.n}</span>
              <span className="flex flex-col">
                <span className="font-display text-lg font-bold">{tr("chapter", { n: c.n })}: {t(c.title, locale)}</span>
                <span className="text-mist">{t(c.summary, locale)}</span>
                <span className="mt-1 text-sm text-sand/70">{tr("missions")}: {c.missions.length}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Shell>
  );
}

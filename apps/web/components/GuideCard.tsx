import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { categoryBySlug, t, type Guide } from "@/lib/data";
import { GuideCover } from "./GuideCover";

export function GuideCard({ guide }: { guide: Guide }) {
  const locale = useLocale();
  const tr = useTranslations("guide");
  const cat = categoryBySlug(guide.category)!;
  return (
    <Link href={`/guide/${guide.slug}`} className="sign group flex flex-col overflow-hidden">
      <GuideCover category={guide.category} seed={guide.slug} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-sm font-semibold" style={{ color: cat.hue[0] }}>{t(cat.name, locale)}</span>
        <h3 className="text-[17px] font-semibold leading-snug">{t(guide.title, locale)}</h3>
        <p className="line-clamp-2 text-[15px] text-mist">{t(guide.summary, locale)}</p>
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-mist">
          <span>{tr(`diff${guide.difficulty}`)}</span>
          <span>{tr("minutes", { n: guide.minutes })}</span>
          {guide.chapter && <span>{tr("chapter", { n: guide.chapter })}</span>}
        </div>
      </div>
    </Link>
  );
}

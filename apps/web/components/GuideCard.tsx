import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { categoryBySlug, sourceThumb, t, type Guide } from "@/lib/data";
import { GuideCover } from "./GuideCover";
import { SafeImg } from "./SafeImg";

export function GuideCard({ guide }: { guide: Guide }) {
  const locale = useLocale();
  const tr = useTranslations("guide");
  const cat = categoryBySlug(guide.category)!;
  const thumb = guide.sources.map(sourceThumb).find(Boolean);
  return (
    <Link href={`/guide/${guide.slug}`} className="sign group flex flex-col overflow-hidden">
      {thumb ? (
        <div className="relative aspect-[16/9] overflow-hidden bg-night">
          <GuideCover category={guide.category} seed={guide.slug} className="absolute inset-0" />
          <SafeImg src={thumb} className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        </div>
      ) : (
        <GuideCover category={guide.category} seed={guide.slug} className="aspect-[16/9]" />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-sm font-semibold" style={{ color: cat.hue[0] }}>{t(cat.name, locale)}</span>
        <h3 className="text-[17px] font-semibold leading-snug">{t(guide.title, locale)}</h3>
        <p className="line-clamp-2 text-[15px] text-mist">{t(guide.summary, locale)}</p>
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-mist">
          {guide.difficulty && <span>{tr(`diff${guide.difficulty}`)}</span>}
          {guide.minutes && <span>{tr("minutes", { n: guide.minutes })}</span>}
          {guide.chapter && <span>{tr("chapter", { n: guide.chapter })}</span>}
        </div>
      </div>
    </Link>
  );
}

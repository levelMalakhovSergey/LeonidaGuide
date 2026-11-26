import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function Footer() {
  const t = useTranslations("footer");
  const n = useTranslations("nav");
  return (
    <footer className="mt-16 border-t border-line bg-night-2">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-6 py-10 sm:flex-row sm:justify-between">
        <div className="max-w-[46ch]">
          <span className="neon-pink font-display text-lg font-black">LEONIDA</span>
          <span className="ml-2 font-display text-sm text-aqua">guide</span>
          <p className="mt-3 text-sm text-mist">{t("disclaimer")}</p>
          <p className="mt-2 text-sm text-sunset">{t("demo")}</p>
        </div>
        <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm" aria-label="Footer">
          <Link href="/map" className="hover:text-aqua">{n("map")}</Link>
          <Link href="/story" className="hover:text-aqua">{n("story")}</Link>
          <Link href="/guides" className="hover:text-aqua">{n("guides")}</Link>
          <Link href="/vehicles" className="hover:text-aqua">{n("vehicles")}</Link>
          <Link href="/characters" className="hover:text-aqua">{n("characters")}</Link>
          <Link href="/music" className="hover:text-aqua">{n("music")}</Link>
          <Link href="/checklist" className="hover:text-aqua">{n("checklist")}</Link>
        </nav>
      </div>
    </footer>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { categories, chapters, t } from "@/lib/data";
import { Icon } from "./Icon";

type Menu = "story" | "guides" | null;

export function Header() {
  const tr = useTranslations("nav");
  const ts = useTranslations("story");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  const active = (p: string) => (p === "/" ? pathname === "/" : pathname.startsWith(p));
  const linkCls = (p: string) =>
    `flex h-11 items-center rounded-lg px-3 text-[15px] font-semibold transition-colors hover:text-aqua ${active(p) ? "text-aqua" : "text-sand"}`;

  const storyItems = chapters.map((c) => ({ href: `/story/${c.n}`, label: ts("chapter", { n: c.n }), sub: t(c.title, locale) }));
  const guideItems = categories.map((c) => ({ href: `/guides/${c.slug}`, label: t(c.name, locale), sub: t(c.blurb, locale), color: c.hue[0] }));

  const dropdown = (key: Exclude<Menu, null>, label: string, base: string, all: string, items: { href: string; label: string; sub: string; color?: string }[]) => (
    <div className="relative">
      <button type="button" aria-expanded={open === key} aria-haspopup="true"
        onClick={() => setOpen(open === key ? null : key)} className={`${linkCls(base)} gap-1`}>
        {label}
        <Icon name="chevron" size={16} className={`transition-transform ${open === key ? "rotate-180" : ""}`} />
      </button>
      {open === key && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(560px,80vw)] rounded-2xl border border-line bg-night-2 p-3 shadow-2xl shadow-black/50">
          <div className="grid grid-cols-2 gap-1">
            {items.map((i) => (
              <Link key={i.href} href={i.href} className="rounded-xl p-3 hover:bg-panel">
                <span className="block font-semibold" style={i.color ? { color: i.color } : undefined}>{i.label}</span>
                <span className="block text-sm text-mist">{i.sub}</span>
              </Link>
            ))}
          </div>
          <Link href={base} className="mt-2 block rounded-xl border-t border-line px-3 pt-3 pb-1 text-sm font-semibold text-aqua">{all}</Link>
        </div>
      )}
    </div>
  );

  return (
    <div ref={ref} className="sticky top-0 z-40 border-b border-line/70 bg-night/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1560px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-baseline gap-2" aria-label="Leonida Guide">
          <span className="neon-pink font-display text-[22px] font-black tracking-tight">LEONIDA</span>
          <span className="font-display text-[13px] font-semibold text-aqua">guide</span>
        </Link>

        <nav className="ml-2 hidden items-center xl:flex" aria-label="Main">
          <Link href="/map" className={linkCls("/map")}>{tr("map")}</Link>
          {dropdown("story", tr("story"), "/story", tr("allChapters"), storyItems)}
          {dropdown("guides", tr("guides"), "/guides", tr("allGuides"), guideItems)}
          <Link href="/vehicles" className={linkCls("/vehicles")}>{tr("vehicles")}</Link>
          <Link href="/characters" className={linkCls("/characters")}>{tr("characters")}</Link>
          <Link href="/music" className={linkCls("/music")}>{tr("music")}</Link>
          <Link href="/checklist" className={linkCls("/checklist")}>{tr("checklist")}</Link>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <Link href="/search" aria-label={tr("search")} className="grid h-11 w-11 place-items-center rounded-lg hover:text-aqua">
            <Icon name="search" />
          </Link>
          <div className="hidden items-center rounded-lg border border-line p-1 sm:flex" role="group" aria-label={tr("language")}>
            {routing.locales.map((l) => (
              <Link key={l} href={pathname} locale={l} aria-current={l === locale ? "true" : undefined}
                className={`rounded-md px-2.5 py-1.5 text-sm font-bold uppercase ${l === locale ? "bg-flamingo text-night" : "text-mist hover:text-sand"}`}>
                {l}
              </Link>
            ))}
          </div>
          <button type="button" className="grid h-11 w-11 place-items-center rounded-lg xl:hidden"
            aria-label={mobile ? tr("close") : tr("menu")} aria-expanded={mobile} onClick={() => setMobile(!mobile)}>
            <Icon name={mobile ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {mobile && (
        <nav className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-night-2 px-4 pb-8 pt-2 xl:hidden" aria-label="Mobile">
          <Link href="/map" className={linkCls("/map")}>{tr("map")}</Link>
          <p className="mt-3 px-3 text-sm font-semibold text-mist">{tr("story")}</p>
          <div className="grid grid-cols-2 gap-1">
            {storyItems.map((i) => <Link key={i.href} href={i.href} className="rounded-lg px-3 py-2.5 text-[15px] hover:bg-panel">{i.label}</Link>)}
          </div>
          <p className="mt-3 px-3 text-sm font-semibold text-mist">{tr("guides")}</p>
          <div className="grid grid-cols-2 gap-1">
            {guideItems.map((i) => <Link key={i.href} href={i.href} className="rounded-lg px-3 py-2.5 text-[15px] hover:bg-panel" style={{ color: i.color }}>{i.label}</Link>)}
          </div>
          <div className="mt-3 border-t border-line pt-2">
            <Link href="/vehicles" className={linkCls("/vehicles")}>{tr("vehicles")}</Link>
            <Link href="/characters" className={linkCls("/characters")}>{tr("characters")}</Link>
            <Link href="/music" className={linkCls("/music")}>{tr("music")}</Link>
            <Link href="/checklist" className={linkCls("/checklist")}>{tr("checklist")}</Link>
          </div>
          <div className="mt-4 flex gap-2 px-3">
            {routing.locales.map((l) => (
              <Link key={l} href={pathname} locale={l}
                className={`rounded-md px-4 py-2 text-sm font-bold uppercase ${l === locale ? "bg-flamingo text-night" : "border border-line text-mist"}`}>{l}</Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

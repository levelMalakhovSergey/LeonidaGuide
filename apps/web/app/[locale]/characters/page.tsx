import { setRequestLocale, getTranslations } from "next-intl/server";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { characters, t } from "@/lib/data";

export default async function CharactersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("characters");
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {characters.map((c) => (
          <article key={c.slug} className="sign flex flex-col items-start gap-3 p-5">
            {/* Monogram placeholder until we have our own character art. */}
            <span className="grid h-20 w-20 place-items-center rounded-2xl font-display text-2xl font-black text-night" style={{ background: c.hue }}>{c.initials}</span>
            <h2 className="font-display text-base font-bold sm:text-lg">{c.name}</h2>
            <p className="text-sm text-mist">{t(c.role, locale)}</p>
          </article>
        ))}
      </div>
    </Shell>
  );
}

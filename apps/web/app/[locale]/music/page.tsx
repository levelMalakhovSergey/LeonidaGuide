import { setRequestLocale, getTranslations } from "next-intl/server";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { stations, t } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const tr = await getTranslations({ locale, namespace: "music" });
  return { title: tr("title"), description: tr("subtitle") };
}

export default async function MusicPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("music");
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {stations.map((s, i) => (
          <li key={s.slug} className="sign flex flex-col overflow-hidden">
            {/* Station "dial": equaliser bars in the station colour */}
            <div className="flex h-24 items-end gap-1.5 px-5 pb-4 pt-5" style={{ background: `linear-gradient(180deg, ${s.color}26, transparent)` }} aria-hidden="true">
              {Array.from({ length: 22 }, (_, k) => (
                <span key={k} className="eq-bar w-full rounded-sm" style={{ background: s.color, height: `${20 + ((k * 37 + i * 13) % 70)}%`, animationDelay: `${(k % 7) * 0.12}s` }} />
              ))}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5 pt-3">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-xl font-bold" style={{ color: s.color }}>{s.name}</h2>
                {s.freq && <span className="font-display text-sm font-bold text-mist">{s.freq}</span>}
              </div>
              <p className="text-sm"><span className="text-mist">{tr("genre")}:</span> {t(s.genre, locale)}</p>
              <p className="text-sm text-palm">{tr("confirmed")}</p>
              <p className="text-sm text-mist">{tr("tracksSoon")}</p>
              <a href={`https://open.spotify.com/search/${encodeURIComponent(`GTA VI ${s.name}`)}`} target="_blank" rel="noopener noreferrer"
                className="mt-auto pt-2 text-sm font-semibold text-aqua hover:underline">{tr("find")}</a>
            </div>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { VehicleArt } from "@/components/VehicleArt";
import { t, vehicles } from "@/lib/data";

export default async function VehiclesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("vehicles");
  const nf = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const max = Math.max(...vehicles.map((v) => v.speed));
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((v) => (
          <article key={v.slug} className="sign flex flex-col overflow-hidden">
            <VehicleArt vehicle={v} label={v.photo ? undefined : tr("photoSoon")} className="aspect-[16/8]" />
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div>
                <h2 className="font-display text-lg font-bold">{v.name}</h2>
                <p className="text-sm text-mist">{tr("like")}: {v.like} · {t(v.klass, locale)}</p>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-sm"><span className="text-mist">{tr("speed")}</span><span className="whitespace-nowrap font-semibold">{tr("kmh", { n: v.speed })}</span></div>
                <div className="h-2 rounded-full bg-night"><div className="h-2 rounded-full bg-sunset" style={{ width: `${(v.speed / max) * 100}%` }} /></div>
              </div>
              <div className="flex justify-between text-sm"><span className="text-mist">{tr("price")}</span><span className="whitespace-nowrap font-semibold">{nf.format(v.price)}</span></div>
              {v.guide && <Link href={`/guide/${v.guide}`} className="mt-auto text-sm font-semibold text-aqua hover:underline">{tr("guide")}</Link>}
            </div>
          </article>
        ))}
      </div>
    </Shell>
  );
}

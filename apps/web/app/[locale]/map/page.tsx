import { setRequestLocale, getTranslations } from "next-intl/server";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { MapExplorer } from "@/components/MapExplorer";
import { getMapLocations } from "@/lib/content";
import { mapPointTypes } from "@/lib/data";

export const revalidate = 60;

export default async function MapPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("map");
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <MapExplorer extraPoints={await getMapLocations(mapPointTypes.map((m) => m.type))} />
    </Shell>
  );
}

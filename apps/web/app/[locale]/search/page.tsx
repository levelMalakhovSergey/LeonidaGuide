import { setRequestLocale, getTranslations } from "next-intl/server";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { SearchClient } from "@/components/SearchClient";
import { getGuides } from "@/lib/content";

export const revalidate = 60;

export default async function SearchPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("search");
  return (
    <Shell>
      <PageHead title={tr("title")} />
      <SearchClient guides={await getGuides()} />
    </Shell>
  );
}

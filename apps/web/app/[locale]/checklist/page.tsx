import { setRequestLocale, getTranslations } from "next-intl/server";
import { Shell } from "@/components/Shell";
import { PageHead } from "@/components/PageHead";
import { Checklist } from "@/components/Checklist";

export default async function ChecklistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations("checklist");
  return (
    <Shell>
      <PageHead title={tr("title")} subtitle={tr("subtitle")} />
      <Checklist />
    </Shell>
  );
}

import { useTranslations } from "next-intl";

// Placeholder for future ad units. Hidden below 1400px so content keeps its width.
export function AdSlot({ position }: { position: "left" | "right" }) {
  const t = useTranslations("ad");
  return (
    <aside aria-label={t("label")} data-position={position}
      className="sticky top-24 hidden h-[600px] w-[160px] shrink-0 items-center justify-center rounded-xl border border-dashed border-line text-center text-sm text-mist/70 min-[1400px]:flex">
      {t("label")}
      <br />160×600
    </aside>
  );
}

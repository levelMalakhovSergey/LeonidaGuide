"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Mission = { title: string; guideSlug?: string; guideTitle?: string };

export function MissionList({ missions }: { missions: Mission[] }) {
  const t = useTranslations("story");
  const [show, setShow] = useState(false);
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">{t("missions")}</h2>
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
          className="h-11 rounded-xl border border-line px-4 text-sm font-semibold hover:border-aqua hover:text-aqua">
          {show ? t("hideSpoilers") : t("showSpoilers")}
        </button>
      </div>
      <ol className="flex flex-col gap-3">
        {missions.map((m, i) => (
          <li key={i} className="sign flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-3">
              <span className="font-display font-bold text-sunset">{i + 1}</span>
              <span className={`font-semibold ${show ? "" : "spoiler"}`} aria-hidden={!show}>{m.title}</span>
            </span>
            {m.guideSlug ? (
              <Link href={`/guide/${m.guideSlug}`} className="text-sm font-semibold text-aqua hover:underline">{m.guideTitle}</Link>
            ) : (
              <span className="text-sm text-mist">{t("noGuide")}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

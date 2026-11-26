"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// Mock: will POST a report to the backend so the admin sees which guides broke after a patch.
export function OutdatedButton() {
  const t = useTranslations("guide");
  const [sent, setSent] = useState(false);
  return sent ? (
    <p role="status" className="flex h-11 items-center text-sm text-palm">{t("outdatedThanks")}</p>
  ) : (
    <button type="button" onClick={() => setSent(true)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold text-mist hover:border-sunset hover:text-sunset">
      {t("outdated")}
    </button>
  );
}

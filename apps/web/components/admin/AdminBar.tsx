"use client";
import { useTranslations } from "next-intl";
import { supabase } from "@/lib/supabase";

export function AdminBar({ email, back }: { email: string; back?: boolean }) {
  const t = useTranslations("admin");
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        {back ? <a href="/admin/" className="text-sm text-mist hover:text-aqua">{t("back")}</a>
          : <span className="font-bold">Leonida Guide · {t("title")}</span>}
        <span className="ml-auto truncate text-sm text-mist">{email}</span>
        <button type="button" onClick={() => supabase().auth.signOut()} className="text-sm text-mist hover:text-aqua">{t("signOut")}</button>
      </div>
    </header>
  );
}

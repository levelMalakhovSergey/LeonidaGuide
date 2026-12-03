import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import messages from "@/messages/ru.json";

// The admin is for the site owner only: Russian UI, not indexed, rendered in the browser
// (it talks to Supabase with the publishable key; RLS decides what an admin may do).
export const metadata: Metadata = { title: "Админка · Leonida Guide", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  setRequestLocale("ru"); // lets the page render statically (no request headers needed)
  return (
    <html lang="ru">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Unbounded:wght@500;700&subset=cyrillic,latin-ext&display=swap" />
      </head>
      <body className="min-h-dvh">
        <NextIntlClientProvider locale="ru" messages={messages} timeZone="Europe/Warsaw">
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

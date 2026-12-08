import type { NextConfig } from "next";
import { loadEnvConfig } from "@next/env";
import createNextIntlPlugin from "next-intl/plugin";
import path from "node:path";

// One .env.local for the whole monorepo lives in the repo root. Next has already loaded env files from
// apps/web before reading this config and caches the result, so the root files need forceReload.
loadEnvConfig(path.resolve(__dirname, "../.."), process.env.NODE_ENV !== "production", undefined, true);

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const config: NextConfig = {
  // STATIC_EXPORT=1 builds a static preview (no server) — used for the hosted mock-up.
  output: process.env.STATIC_EXPORT ? "export" : undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@leonida/shared", "@leonida/db"],
  // Only public values go to the browser. The admin works through the publishable key + row-level security;
  // SUPABASE_SECRET_KEY and DATABASE_URL are never exposed.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
    // The chat needs the server (/api/chat); a static preview has none, so the button is hidden there.
    NEXT_PUBLIC_CHAT_ENABLED: process.env.STATIC_EXPORT || process.env.CHAT_ENABLED === "0" ? "0" : "1",
  },
};

export default withNextIntl(config);

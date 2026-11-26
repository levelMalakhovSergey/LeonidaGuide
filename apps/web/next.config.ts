import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const config: NextConfig = {
  // STATIC_EXPORT=1 builds a static preview (no server) — used for the hosted mock-up.
  output: process.env.STATIC_EXPORT ? "export" : undefined,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default withNextIntl(config);

import type { NextConfig } from "next";
import { resolveSiteRuntime, selectLocale, redirectRules, checkPath } from "@openblog/core";

import config from "../../openblog.config";

const runtime = resolveSiteRuntime(selectLocale(config, process.env.OPENBLOG_LOCALE));
checkPath(runtime.blogBasePath || "/");

const nextConfig: NextConfig = {
  async redirects() { return redirectRules(config); },
  env: {
    OPENBLOG_STATIC: process.env.OPENBLOG_STATIC === "1" ? "1" : "0",
    OPENBLOG_LOCALE: runtime.site.locale,
    OPENBLOG_SEARCH: config.discovery?.search ? "true" : "false",
    FEATURES_RSS: runtime.features.rss ? "true" : "false",
    OPENBLOG_DEPLOY_MODE: runtime.deployMode,
    OPENBLOG_BLOG_BASE_PATH: runtime.blogBasePath,
  },
  images: { unoptimized: process.env.OPENBLOG_STATIC === "1" },
  trailingSlash: false,
  assetPrefix: process.env.ASSET_PREFIX || undefined,
  transpilePackages: [
    "@openblog/core",
    "@openblog/content",
    "@openblog/components",
    "@openblog/themes",
  ],
};

export default nextConfig;

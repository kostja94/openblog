import type { NextConfig } from "next";
import { resolveSiteRuntime } from "@openblog/core";

import config from "../../openblog.config";

const runtime = resolveSiteRuntime(config);

const nextConfig: NextConfig = {
  env: {
    FEATURES_RSS: runtime.features.rss ? "true" : "false",
    OPENBLOG_DEPLOY_MODE: runtime.deployMode,
    OPENBLOG_BLOG_BASE_PATH: runtime.blogBasePath,
  },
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

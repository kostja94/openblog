import type { MetadataRoute } from "next";

import { localeConfigs, createSiteHelpers, resolveSiteRuntime } from "@openblog/core";
import { sourceConfig, siteHelpers } from "@/lib/openblog-config";

export default function robots(): MetadataRoute.Robots {
  const sitemapPath = siteHelpers.isSubdomainMode()
    ? "/sitemap.xml"
    : `${siteHelpers.blogPath().replace(/\/$/, "")}/sitemap.xml`;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: sourceConfig.i18n ? localeConfigs(sourceConfig).map(config => {
      const helpers = createSiteHelpers(resolveSiteRuntime(config));
      return helpers.absoluteUrl(helpers.blogPath("sitemap.xml"));
    }) : siteHelpers.absoluteUrl(sitemapPath),
  };
}

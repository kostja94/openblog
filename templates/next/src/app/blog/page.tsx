import { BlogArchivePage, blogArchiveMetadata } from "@/lib/archive-pages";

import { localeConfigs, createSiteHelpers, resolveSiteRuntime } from "@openblog/core";
import { sourceConfig } from "@/lib/openblog-config";

const metadataForIndex = blogArchiveMetadata();
export const metadata = sourceConfig.i18n ? {
  ...metadataForIndex,
  alternates: {
    ...metadataForIndex.alternates,
    languages: Object.fromEntries(localeConfigs(sourceConfig).map(config =>
      [config.site.locale, createSiteHelpers(resolveSiteRuntime(config)).blogIndexUrl()])),
  },
} : metadataForIndex;
export default function BlogIndexPage() { return <BlogArchivePage />; }

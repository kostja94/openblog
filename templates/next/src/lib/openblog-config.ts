import {
  createSiteHelpers,
  resolveSiteRuntime,
  resolveThemeConfig,
  selectLocale,
} from "@openblog/core";
import { getThemeStylesheet } from "@openblog/themes";

import config from "../../../../openblog.config";

export const sourceConfig = config;
const selected = selectLocale(config, process.env.OPENBLOG_LOCALE);
export { selected as config };

export const siteRuntime = resolveSiteRuntime(selected);
export const siteHelpers = createSiteHelpers(siteRuntime);

export const site = {
  name: config.site.name,
  tagline: config.site.tagline ?? "",
  description: config.site.description,
  github: config.site.github ?? "",
  locale: selected.site.locale,
} as const;

export const resolvedTheme = resolveThemeConfig(config.theme);

export function getThemeImportPath(): string {
  return getThemeStylesheet(resolvedTheme.preset);
}

export function getThemeColorModeClass(): string {
  if (resolvedTheme.colorMode === "system") return "ob-theme-system";
  if (resolvedTheme.colorMode === "dark") return "ob-theme-dark";
  return "ob-theme-light";
}

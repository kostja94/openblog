import type { OpenBlogConfig } from "../config/types";
import { resolveSiteRuntime } from "./context";

export function localeConfigs(source: OpenBlogConfig): OpenBlogConfig[] {
  if (!source.i18n) return [source];
  const { locales, prefixDefault } = source.i18n;
  if (!locales.length || new Set(Intl.getCanonicalLocales(locales)).size !== locales.length)
    throw new Error("Expected distinct language tags");
  const base = resolveSiteRuntime(source).blogBasePath;
  return locales.map((locale, i) => {
    if (!/^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]+)*$/.test(locale)) throw new Error("Invalid locale: " + locale);
    const prefix = i || prefixDefault ? "/" + locale : "";
    return {
      ...source,
      site: { ...source.site, locale, blogBasePath: prefix + base || "/",
        deployMode: prefix ? "subdirectory" : source.site.deployMode },
      content: { ...source.content, options: { dir: source.content.options.dir + "/" + locale } },
    };
  });
}

export function selectLocale(config: OpenBlogConfig, locale?: string) {
  const all = localeConfigs(config);
  const current = locale ? all.find(c => c.site.locale === locale) : all[0];
  if (!current) throw new Error("Unknown OPENBLOG_LOCALE: " + locale);
  return current;
}

export function checkPath(value: string) {
  if (value !== "/" && !/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(value))
    throw new Error("Expected a safe absolute route: " + value);
  return value;
}

export function redirectRules(config: OpenBlogConfig) {
  return Object.entries(config.redirects ?? {}).map(([source, destination]) => {
    if (source === "/" || Object.hasOwn(config.redirects!, destination))
      throw new Error("Invalid redirect or chain: " + source);
    return { source: checkPath(source), destination: checkPath(destination), permanent: true };
  });
}

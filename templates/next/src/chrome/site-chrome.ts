import type { OpenBlogChromeNavLink } from "@openblog/core";

import { config } from "@/lib/openblog-config";
import { siteHelpers } from "@/lib/openblog-config";
import { resolveChromeBrand as resolveBrand } from "@openblog/core";
import { defaultChromeLinks } from "./default-links";

export type SiteNavLink = OpenBlogChromeNavLink;

export type SiteFooterColumn = {
  title: string;
  links: SiteNavLink[];
};

export { resolveChromeBrand } from "@openblog/core";
export { config as openblogConfig };

const defaults = defaultChromeLinks(config, siteHelpers);

function getProductHome(): string {
  return resolveBrand(config).homeUrl;
}

function defaultHeaderLinks(): SiteNavLink[] {
  return defaults.header;
}

function defaultFooterColumns(): SiteFooterColumn[] {
  return defaults.footer;
}

function defaultFooterLegalLinks(): SiteNavLink[] {
  return defaults.legal;
}

/** Header nav — config.chrome.nav overrides defaults */
export const headerLinks: SiteNavLink[] =
  config.chrome?.nav ?? defaultHeaderLinks();

/** Footer columns — config.chrome.footer.columns overrides defaults */
export const footerColumns: SiteFooterColumn[] =
  config.chrome?.footer?.columns ?? defaultFooterColumns();

/** Footer legal links — config.chrome.footer.legal overrides defaults */
export const footerLegalLinks: SiteNavLink[] =
  config.chrome?.footer?.legal ?? defaultFooterLegalLinks();

/** @deprecated Use config.chrome.siteUrl */
export const PRODUCT_HOME = getProductHome();

import { resolveChromeBrand, type OpenBlogConfig, type OpenBlogChromeNavLink, type SiteHelpers } from "@openblog/core";

/** Defaults advertise only destinations supplied by this project. */
export function defaultChromeLinks(config: OpenBlogConfig, site: SiteHelpers) {
  const home = resolveChromeBrand(config).homeUrl;
  const github = config.site.github?.trim().replace(/\/$/, "");
  const blog: OpenBlogChromeNavLink = { label: "Blog", href: site.blogPath(), match: "blog" };
  const repository: OpenBlogChromeNavLink[] = github ? [{ label: "GitHub", href: github, external: true }] : [];
  return {
    header: [{ label: "Home", href: home }, blog, ...repository] as OpenBlogChromeNavLink[],
    footer: [{ title: config.site.name, links: [blog, ...repository] }],
    legal: [] as OpenBlogChromeNavLink[],
  };
}

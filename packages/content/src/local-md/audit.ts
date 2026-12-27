import { checkEditorial, collections, extractMarkdownReferences, resolveOptionalComponents, type OpenBlogConfig } from "@openblog/core";
import { publishedRoutes, validatePostReferences } from "./references";
import type { createEditions } from "./editions";

export async function auditCatalog(catalog: ReturnType<typeof createEditions>, source: OpenBlogConfig, publicDir: string) {
  catalog.checkLayout();
  const editions = catalog.editions.map(e => ({ site: e.helpers, posts: e.adapter.listPosts(), search: source.discovery?.search }));
  const inventory = publishedRoutes(editions);
  const inbound = new Map([...inventory.articles.keys()].map(url => [url, new Set<string>()]));
  const errors: string[] = [];
  const warnings: string[] = [];
  const groups = [];
  for (const { site, posts } of editions) {
    const locale = site.runtime.site.locale;
    const refs = await validatePostReferences(posts, site, {
      inventory, publicDir, extractTldr: resolveOptionalComponents(source).tldr,
    });
    errors.push(...[...checkEditorial(posts, source), ...refs.errors].map(message => locale + ": " + message));
    warnings.push(...refs.warnings.map(message => locale + ": " + message));
    for (const post of posts) {
      const current = site.postPath(post.slug);
      for (const ref of extractMarkdownReferences(post.content).references) {
        if (ref.kind !== "link") continue;
        try {
          const url = new URL(ref.url, site.absoluteUrl(current));
          if (url.origin !== new URL(site.runtime.siteUrl).origin) continue;
          const route = decodeURIComponent(url.pathname).replace(/\/$/, "");
          if (route !== current) inbound.get(route)?.add(current);
        } catch { /* malformed links are reported by reference validation */ }
      }
    }
    for (const group of collections(posts))
      groups.push({ path: site.blogPath(group.path), articles: group.posts.map(post => post.slug) });
  }
  const articles = [...inbound].map(([path, from]) => ({ path, from: [...from] }));
  return { errors, warnings, groups, articles, orphans: articles.filter(row => !row.from.length).map(row => row.path) };
}

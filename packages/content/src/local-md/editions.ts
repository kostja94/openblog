import fs from "node:fs";
import path from "node:path";
import { createSiteHelpers, localeConfigs, resolveSiteRuntime, type OpenBlogConfig, type Post } from "@openblog/core";
import { createLocalMdAdapter } from "./adapter";
import { createContentService } from "../types";

/** Framework-independent host API. One immutable snapshot per language and caller. */
export function createEditions(source: OpenBlogConfig, cwd: string, cache = true) {
  const taxonomyRoot = path.resolve(cwd, source.content.options.dir);
  const editions = localeConfigs(source).map(config => {
    const runtime = resolveSiteRuntime(config);
    const locale = config.site.locale;
    const contentDir = path.resolve(cwd, config.content.options.dir);
    const adapter = createLocalMdAdapter({ contentDir, taxonomyRoot, features: runtime.features, locale, siteId: source.siteId, cache });
    return { config, locale, contentDir, helpers: createSiteHelpers(runtime), adapter, content: createContentService(adapter) };
  });
  function translations() {
    const result = new Map<string, Record<string, string>>();
    if (source.i18n) for (const edition of editions) {
      for (const post of edition.adapter.listPosts()) {
        const key = post.translationKey ?? post.slug;
        const urls = result.get(key) ?? {};
        urls[edition.locale] = edition.helpers.absoluteUrl(edition.helpers.postPath(post.slug));
        result.set(key, urls);
      }
    }
    return result;
  }
  let links: ReturnType<typeof translations> | undefined;
  return {
    editions, taxonomyRoot,
    checkLayout() {
      const allowed = new Set(editions.map(entry => path.resolve(entry.contentDir)));
      function visit(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const name = path.join(dir, entry.name);
          if (entry.isSymbolicLink()) throw new Error("Unexpected link in article tree: " + name);
          if (entry.isDirectory()) visit(name);
          else if (/\.md$/i.test(entry.name) && (!allowed.has(dir) || !entry.name.endsWith(".md")))
            throw new Error("Unmanaged article. Check i18n configuration: " + name);
        }
      }
      visit(taxonomyRoot);
      for (const dir of allowed) if (!fs.statSync(dir).isDirectory()) throw new Error("Expected article directory: " + dir);
    },
    invalidate() {
      links = undefined;
      editions.forEach(e => e.adapter.invalidate());
    },
    languages(post: Pick<Post, "translationKey" | "slug">) {
      const map = cache ? (links ??= translations()) : translations();
      const urls = map.get(post.translationKey ?? post.slug);
      return urls && Object.keys(urls).length > 1 ? { ...urls } : undefined;
    },
  };
}

import path from "path";

import { publishedRoutes, validatePostReferences } from "@openblog/content/local-md/references";
import { checkEditorial, redirectRules, checkPath, resolveOptionalComponents, validateRequiredComponents, validateArticleContent } from "@openblog/core";
import { loadEnvConfig } from "@next/env";
import { pathToFileURL } from "url";

import { inspectLocalCover, renderSocialCover } from "../src/lib/cover-assets";

async function loadConfig() {
  const configPath = path.resolve(__dirname, "../../../openblog.config.ts");
  const mod = await import(pathToFileURL(configPath).href);
  return mod.default as import("@openblog/core").OpenBlogConfig;
}

async function main() {
  Object.assign(process.env, { NODE_ENV: process.env.NODE_ENV ?? "production" });
  loadEnvConfig(process.cwd(), false);
  const source = await loadConfig();
  const { createEditions } = await import("@openblog/content/local-md");
  const catalog = createEditions(source, process.cwd());
  catalog.checkLayout();
  const inventory = publishedRoutes(catalog.editions.map(({ helpers, adapter }) =>
    ({ site: helpers, posts: adapter.listPosts(), search: source.discovery?.search })));
  const { routes, articles } = inventory;
  for (const { config, adapter, helpers } of catalog.editions) {
    checkPath(helpers.blogPath());
    const origin = new URL(helpers.runtime.siteUrl);
    if (!/^https?:$/.test(origin.protocol) || origin.origin !== helpers.runtime.siteUrl)
      throw new Error("Expected a plain HTTP(S) site origin");
    const unknownRequired = validateRequiredComponents(config);

    if (unknownRequired.length > 0) {
      console.error(
        `\n✗ Unknown components.required ids: ${unknownRequired.join(", ")}`,
      );
      console.error(
        "  Known ids: breadcrumbs, post-title, post-meta, post-dek, featured-image, markdown",
      );
      process.exit(1);
    }

    const posts = adapter.listPosts(true);
    const editorial = checkEditorial(posts, config);
    if (editorial.length) throw new Error(editorial.join("\n"));
    for (const post of posts) {
      const errors = validateArticleContent(post.content, !post.draft);
      if (errors.length) throw new Error(config.site.locale + "/" + post.slug + ".md: " + errors.join(", "));
    }
    const references = await validatePostReferences(posts, helpers, {
      inventory,
      publicDir: path.join(process.cwd(), "public"),
      extractTldr: resolveOptionalComponents(config).tldr,
      inspectImage: (pathname) => inspectLocalCover(pathname),
    });
    references.warnings.forEach((message) => console.warn(`Warning: ${message}`));
    if (references.errors.length) {
      references.errors.forEach((message) => console.error(`✗ ${message}`));
      process.exit(1);
    }
    let failed = false;
    for (const post of posts) {
      const file = `${post.slug}.md`;
      if (post.cover) {
        try {
          const asset = await inspectLocalCover(post.cover);
          if (asset) {
            await renderSocialCover(post.cover);
            console.log(`  cover: ${asset.width}×${asset.height} ${asset.format} → 1200×630 PNG`);
            if (asset.hasSvgText) console.warn(`  Warning: ${file} SVG text depends on installed fonts; use outlined text or a raster source for consistent brand typography.`);
            if (asset.width < 1200 || asset.height < 630) console.warn(`  Warning: ${file} cover is smaller than the recommended 1200×630; conversion does not restore detail.`);
          } else console.warn(`  Warning: ${file} remote cover is not fetched; availability, dimensions and social format remain unverified.`);
        } catch (error) {
          failed = true;
          console.error(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
      }
      console.log(`✓ ${file}`);
    }

    const authors = new Map(posts.flatMap((post) => post.authors).map((author) => [author.id, author]));
    for (const author of authors.values()) {
      if (!author.avatar) continue;
      try {
        const avatar = await inspectLocalCover(author.avatar);
        if (!avatar) console.warn(`  Warning: author ${author.id} remote avatar is unverified.`);
      } catch (error) {
        failed = true;
        console.error(`✗ Author ${author.id} avatar: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (failed) {
      process.exit(1);
    }

    console.log(`\nValidated ${posts.length} posts.`);
  }
  for (const { source: from, destination } of redirectRules(source)) {
    if (routes.has(from) || !articles.has(destination)) throw new Error("Redirect shadows a route or targets an unpublished article: " + from);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

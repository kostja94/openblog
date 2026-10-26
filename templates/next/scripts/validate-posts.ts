import path from "path";

import { createLocalMdAdapter, validateLocalMdContentDir } from "@openblog/content/local-md";
import { validatePostReferences } from "@openblog/content/local-md/references";
import { resolveFeatures, resolveOptionalComponents, validateRequiredComponents, createSiteHelpers, resolveSiteRuntime } from "@openblog/core";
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
  const config = await loadConfig();
  const { CONTENT_DIR } = await import("../src/lib/content");
  const features = resolveFeatures(config);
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

  const validation = validateLocalMdContentDir(CONTENT_DIR, features);
  if (!validation.ok) {
    validation.errors.forEach((error) => console.error(error));
    process.exit(1);
  }
  const posts = createLocalMdAdapter({ contentDir: CONTENT_DIR, features }).listPosts(true);
  const references = await validatePostReferences(posts, createSiteHelpers(resolveSiteRuntime(config)), {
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

  console.log(`\nValidated ${validation.fileCount} posts.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

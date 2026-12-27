import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import {
  collections, searchDocuments, buildAuthorProfileJsonLd, buildBlogIndexJsonLd, buildBlogPostingJsonLd,
  buildCategoryCollectionJsonLd, buildFaqJsonLd, getPostSocialImage,
  buildBreadcrumbJsonLd, getArticleBreadcrumbItems,
  getArchivePagination, paginatePosts,
} from "@openblog/core";

// Physical Next output paths remain /blog even in externally rewritten deployments.
const outputRoot = path.resolve(".next/server/app/blog");
function readPage(route: string) {
  return fs.readFileSync(path.join(outputRoot, `${route}.html`), "utf8");
}
function schemas(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap((match) => { const value = JSON.parse(match[1]!); return Array.isArray(value) ? value : [value]; });
}
function checkSchema(html: string, expected: Record<string, unknown> | undefined, type: string, route: string) {
  const matches = schemas(html).filter((item) => item["@type"] === type);
  assert.deepEqual(matches, expected ? [expected] : [], `${route}: ${type} must match the content source exactly once`);
}
function meta(html: string, name: string) {
  const tag = [...html.matchAll(/<meta\b[^>]*>/g)].map((match) => match[0])
    .find((item) => item.includes(`property="${name}"`) || item.includes(`name="${name}"`));
  return tag?.match(/\bcontent="([^"]*)"/)?.[1]?.replace(/&(amp|quot|lt|gt|#x27|#39);/g, (entity) => ({ "&amp;": "&", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&#x27;": "'", "&#39;": "'" })[entity]!);
}

async function main() {
  Object.assign(process.env, { NODE_ENV: process.env.NODE_ENV ?? "production" });
  loadEnvConfig(process.cwd(), false);
  // Configuration must be imported after Next's production .env loading.
  const { siteHelpers, config } = await import("../src/lib/openblog-config");
  const { getAllPosts, getBlogIndexData, getPostsByCategory, getPublishedAuthors, getPublishedCategories } = await import("../src/lib/posts");
  const posts = getAllPosts();
  if (config.discovery?.search) {
    const index = fs.readFileSync(path.join(outputRoot, "search.json.body"), "utf8");
    assert.deepEqual(JSON.parse(index), searchDocuments(posts), "Search must match this edition's published snapshot");
    console.log("Search index bytes:", Buffer.byteLength(index));
  }
  for (const group of collections(posts)) {
    const html = readPage(group.path);
    const schema = schemas(html).find(item => item["@type"] === "CollectionPage");
    assert.equal(schema?.url, siteHelpers.absoluteUrl(siteHelpers.blogPath(group.path)));
    const list = schema?.mainEntity as { itemListElement: { url: string }[] };
    assert.deepEqual(list.itemListElement.map(item => item.url),
      group.posts.map(post => siteHelpers.absoluteUrl(siteHelpers.postPath(post.slug))));
  }
  for (const post of posts) {
    const html = readPage(post.slug);
    checkSchema(html, buildBlogPostingJsonLd(post, siteHelpers), "BlogPosting", post.slug);
    checkSchema(html, buildFaqJsonLd(post, siteHelpers), "FAQPage", post.slug);
    const breadcrumbs = getArticleBreadcrumbItems(post.title, post.slug, undefined, undefined, siteHelpers);
    checkSchema(html, buildBreadcrumbJsonLd(breadcrumbs, siteHelpers), "BreadcrumbList", post.slug);
    const image = getPostSocialImage(post, siteHelpers);
    assert.equal(meta(html, "og:image"), image?.url, `${post.slug}: OG image differs from article schema`);
    assert.equal(meta(html, "twitter:image"), image?.url, `${post.slug}: Twitter image differs from OG image`);
    if (post.coverImage?.startsWith("/")) {
      const png = fs.readFileSync(path.join(outputRoot, post.slug, "og.png.body"));
      assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${post.slug}: social image must be PNG`);
      assert.equal(png.readUInt32BE(16), 1200);
      assert.equal(png.readUInt32BE(20), 630);
      assert.equal(meta(html, "og:image:width"), "1200");
      assert.equal(meta(html, "og:image:height"), "630");
    }
  }
  for (let page = 1; page <= getArchivePagination(posts.length).pageCount; page++) {
    const html = page === 1 ? fs.readFileSync(`${outputRoot}.html`, "utf8") : readPage(`page/${page}`);
    checkSchema(html, buildBlogIndexJsonLd(getBlogIndexData(page), siteHelpers), "CollectionPage", `blog page ${page}`);
  }
  for (const author of getPublishedAuthors()) {
    checkSchema(readPage(`author/${author.slug}`), buildAuthorProfileJsonLd(author, siteHelpers), "ProfilePage", author.slug);
  }
  for (const category of getPublishedCategories()) {
    const categoryPosts = getPostsByCategory(category.slug);
    for (let page = 1; page <= getArchivePagination(categoryPosts.length).pageCount; page++) {
      const route = `category/${category.slug}${page > 1 ? `/page/${page}` : ""}`;
      checkSchema(readPage(route), buildCategoryCollectionJsonLd(category, paginatePosts(categoryPosts, page).posts, siteHelpers, page), "CollectionPage", route);
    }
  }
  console.log(`Verified built JSON-LD, social metadata and local OG images for ${posts.length} published article(s), plus index/author/category schemas.`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });

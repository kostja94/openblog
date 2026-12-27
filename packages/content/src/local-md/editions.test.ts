import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { getReadingMinutes, localeConfigs, redirectRules, type OpenBlogConfig } from "@openblog/core";
import { createEditions } from "./editions";
import { planMigration } from "./migration";

const config: OpenBlogConfig = {
  site: { name: "Test", description: "Test", locale: "en", url: "https://site.example", deployMode: "standalone", blogBasePath: "/blog" },
  i18n: { locales: ["en", "zh"] }, theme: "product", content: { adapter: "local-md", options: { dir: "content/blog" } },
};
const roots: string[] = [];
const sample = fs.readFileSync(path.resolve("templates/next/content/blog/how-i-built-openblog-open-source-blog-module.md"), "utf8");
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "editions-"));
  roots.push(root);
  for (const dir of ["authors", "categories"]) {
    const target = path.join(root, "content", dir);
    fs.mkdirSync(target, { recursive: true });
    const source = path.join("templates/next/content", dir);
    for (const name of fs.readdirSync(source)) fs.copyFileSync(path.join(source, name), path.join(target, name));
  }
  function write(locale: string, slug: string, extra = "", raw = sample) {
    const dir = path.join(root, "content/blog", locale);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, slug + ".md"), raw.replace(/^slug:.*$/m, "slug: " + slug + "\n" + extra));
  }
  return { root, write };
}
afterEach(() => {
  vi.restoreAllMocks();
  for (const dir of roots.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

it.each([100, 400, 1000])("reads %i articles once per edition and snapshot", count => {
  const { root, write } = fixture();
  for (let i = 0; i < count; i++) write("en", "post-" + i);
  const { editions, invalidate } = createEditions(config, root);
  const { content } = editions[0];
  const reads = vi.spyOn(fs, "readFileSync");
  const scans = vi.spyOn(fs, "readdirSync");
  const posts = content.listPosts();
  expect(posts).toHaveLength(count);
  expect(reads).toHaveBeenCalledTimes(count + 2);
  expect(scans).toHaveBeenCalledTimes(3);
  reads.mockClear();
  scans.mockClear();
  posts.pop();
  expect(content.listPosts()).toHaveLength(count);
  content.getAdjacentPosts("post-1");
  content.getRelatedPosts(posts[0], 3);
  content.getPost("post-1");
  expect(reads).not.toHaveBeenCalled();
  expect(scans).not.toHaveBeenCalled();
  write("en", "extra");
  invalidate();
  expect(content.listPosts()).toHaveLength(count + 1);
}, 30000);

it("links only published translations, with shared or different slugs", () => {
  const { root, write } = fixture();
  write("en", "hello");
  write("zh", "hello");
  write("en", "first", "translationKey: intro");
  write("zh", "second", "translationKey: intro");
  write("en", "only");
  write("zh", "only", "", sample.replace("draft: false", "draft: true"));
  const catalog = createEditions(config, root);
  expect(catalog.languages({ slug: "hello" })?.zh).toBe("https://site.example/zh/blog/hello");
  expect(catalog.languages({ slug: "first", translationKey: "intro" })).toEqual({
    en: "https://site.example/blog/first", zh: "https://site.example/zh/blog/second",
  });
  expect(catalog.languages({ slug: "only" })).toBeUndefined();
  expect(catalog.editions[1].content.getPost("only")).toBeUndefined();
  write("zh", "dup", "translationKey: intro");
  catalog.invalidate();
  expect(() => catalog.languages({ slug: "hello" })).toThrow("Duplicate translation");
});

it("plans legacy changes only with explicit IDs and editorial fields", () => {
  const { root, write } = fixture();
  write("en", "old", "", sample.replace(/^dek:.*$/m, "").replace(/^excerpt:.*$/m, "")
    .replace(/^categories:.*$/m, "category: News").replace(/^authors:.*$/m, "author: Staff"));
  const { editions, taxonomyRoot } = createEditions(config, root);
  const { contentDir, helpers } = editions[0];
  const original = fs.readFileSync(path.join(contentDir, "old.md"), "utf8");
  expect(planMigration(contentDir, taxonomyRoot, helpers.runtime.features)[0].candidate).toBeUndefined();
  const [row] = planMigration(contentDir, taxonomyRoot, helpers.runtime.features, {
    categories: { News: "announcements" }, authors: { Staff: "openblog-team" },
    articles: { old: { dek: "Intro", excerpt: "Summary" } },
  });
  expect(row.issues).toEqual([]);
  expect(row.candidate).toContain("dek: Intro");
  expect(fs.readFileSync(path.join(contentDir, "old.md"), "utf8")).toBe(original);
});

it("rejects duplicate locales, redirect loops and unsafe destinations", () => {
  expect(() => localeConfigs({ ...config, i18n: { locales: ["en", "EN"] } })).toThrow();
  expect(() => redirectRules({ ...config, redirects: { "/old": "/old" } })).toThrow();
  expect(() => redirectRules({ ...config, redirects: { "/old": "//external" } })).toThrow();
  expect(getReadingMinutes("文".repeat(2000))).toBe(5);
  expect(getReadingMinutes("word ".repeat(400))).toBe(2);
});

it("catches flat and nested articles outside the configured language layout", () => {
  const { root, write } = fixture();
  write("en", "one");
  write("zh", "two");
  expect(() => createEditions({ ...config, i18n: undefined }, root).checkLayout()).toThrow("Unmanaged");
  write("", "flat");
  expect(() => createEditions(config, root).checkLayout()).toThrow("Unmanaged");
});

it("separates shared sites, drafts and languages across public outputs", async () => {
  const { root, write } = fixture();
  write("en", "all", "topics: [intro]\nseries: { id: basics, order: 2 }");
  write("en", "internal", "sites: [beta]");
  write("en", "private", "", sample.replace("draft: false", "draft: true"));
  write("en", "first", "sites: [alpha]\nseries: { id: basics, order: 1 }");
  write("zh", "reading", "", sample + "\n跨语言检索");
  const { collections, searchDocuments, search, buildSitemapXml, buildRssFeed } = await import("@openblog/core");
  const alpha = createEditions({ ...config, siteId: "alpha" }, root);
  const beta = createEditions({ ...config, siteId: "beta" }, root);
  const [en, zh] = alpha.editions;
  expect(beta.editions[0].content.listPosts().map(p => p.slug)).toEqual(["all", "internal"]);
  expect(en.content.getPost("internal", true)).toBeUndefined();
  expect(en.content.getPost("private", true)?.draft).toBe(true);
  const posts = en.content.listPosts();
  const index = searchDocuments(en.content.listPosts(true));
  expect(index.map(doc => doc.slug)).toEqual(["all", "first"]);
  expect(search(index, "git CMS")).toHaveLength(2);
  expect(search(searchDocuments(zh.content.listPosts()), "语言检索")[0].slug).toBe("reading");
  expect(collections(posts).find(g => g.kind === "series")?.posts.map(p => p.slug)).toEqual(["first", "all"]);
  const sitemap = buildSitemapXml(posts, en.helpers);
  expect(sitemap).toContain("/blog/collections/topic/intro");
  expect(sitemap + buildRssFeed(posts, en.helpers)).not.toMatch(/blog\/(private|internal|reading)/);
});

it("reports dead Markdown destinations, inbound links and true editorial orphans", async () => {
  const { root, write } = fixture();
  write("en", "one", "", sample + "\n[Two](/blog/two) [Missing](/blog/gone)");
  write("en", "two");
  write("zh", "two");
  const { auditCatalog } = await import("./audit");
  const result = await auditCatalog(createEditions(config, root), config, path.resolve("templates/next/public"));
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toContain("/blog/gone");
  expect(result.orphans).toEqual(["/blog/one", "/zh/blog/two"]);
});

it("uses editorial priorities without changing chronological neighbors", () => {
  const { root, write } = fixture();
  write("en", "a", "featured: true\nrelated: [c, b]");
  write("en", "b", "pin: 1");
  write("en", "c");
  const { content } = createEditions(config, root).editions[0];
  expect(content.getBlogIndexData().featured?.slug).toBe("a");
  expect(content.getBlogIndexData().latest[0].slug).toBe("b");
  expect(content.getRelatedPosts(content.getPost("a")!).map(post => post.slug)).toEqual(["c", "b"]);
  expect(content.getAdjacentPosts("b").prev?.slug).toBe("c");
});

it("validates custom fields, duplicate series positions, missing manual links and unsafe media", async () => {
  const { root, write } = fixture();
  write("en", "a", "series: { id: course, order: 1 }\nkind: review\nrelated: [gone]");
  write("en", "b", "series: { id: course, order: 1 }");
  const { checkEditorial, themeDeclarations } = await import("@openblog/core");
  const posts = createEditions(config, root).editions[0].content.listPosts();
  const errors = checkEditorial(posts, { ...config, contentTypes: { review: { label: "Review", fields: { rating: "Rating" } } } });
  expect(errors.join(" ")).toMatch(/missing field rating/);
  expect(errors.join(" ")).toContain("Duplicate series");
  expect(errors.join(" ")).toContain("related article gone");
  write("en", "c", "video: { title: Sample, src: 'javascript:bad', captions: /text.vtt }");
  expect(() => createEditions(config, root).editions[0].content.listPosts()).toThrow();
  expect(themeDeclarations({ colors: { accent: "#111" } })).toContain("--ob-color-accent: #111;");
  expect(() => themeDeclarations({ typography: { sans: "x; }" } })).toThrow();
});

it("validates database snapshots with the same article schema and explicit invalidation", async () => {
  const { root } = fixture();
  const { createDatabaseAdapter } = await import("./adapter");
  const rows = [{ slug: "first", markdown: sample.replace(/^slug:.*$/m, "slug: first") }];
  const readRows = vi.fn(() => rows);
  const db = createDatabaseAdapter({ readRows, locale: "en", taxonomyRoot: path.join(root, "content/blog") });
  expect(db.listPosts()[0].authors[0].id).toBe("openblog-team");
  expect(db.getPost("first")?.locale).toBe("en");
  expect(readRows).toHaveBeenCalledTimes(1);
  rows.push(rows[0]);
  db.invalidate();
  expect(() => db.listPosts()).toThrow("Invalid database row");
});

it("skips another site's incompatible metadata before schema validation and migration", () => {
  const { root, write } = fixture();
  write("en", "legacy", "sites: [beta]", sample.replace(/^authors:.*$/m, "author: Staff"));
  write("en", "common");
  const { editions, taxonomyRoot } = createEditions({ ...config, siteId: "alpha" }, root);
  const { contentDir, helpers, adapter } = editions[0];
  expect(adapter.listPosts(true).map(p => p.slug)).toEqual(["common"]);
  const plan = planMigration(contentDir, taxonomyRoot, helpers.runtime.features, { authors: { Staff: "openblog-team" } }, "alpha");
  expect(plan.map(p => p.file)).toEqual(["common.md"]);
});

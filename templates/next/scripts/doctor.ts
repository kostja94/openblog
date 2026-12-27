import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { checkEditorial, checkPath, redirectRules } from "@openblog/core";
import { createEditions, planMigration } from "@openblog/content/local-md";
import { inspectLocalCover } from "../src/lib/cover-assets";

async function main() {
  loadEnvConfig(process.cwd(), false);
  const { sourceConfig } = await import("../src/lib/openblog-config");
  const args = process.argv.slice(2);
  function option(name: string) {
    const i = args.indexOf(name);
    if (i < 0) return undefined;
    if (!args[i + 1] || args[i + 1].startsWith("--")) throw new Error("Missing value for " + name);
    return args[i + 1];
  }
  const migration = args.includes("--migrate");
  const output = option("--out");
  if (option("--from") && option("--from") !== "legacy") throw new Error("Expected --from legacy");
  if (output && (!migration || args.includes("--dry-run"))) throw new Error("--out requires migration without --dry-run");
  const mapping = option("--map");
  const maps = mapping ? JSON.parse(fs.readFileSync(mapping, "utf8")) : {};
  const catalog = createEditions(sourceConfig, process.cwd());
  catalog.checkLayout();
  const warnings: string[] = [];
  const errors: string[] = [];
  const reports = [];
  const candidates = new Map<string, string>();
  const previous = option("--old-base");
  const rules = redirectRules(sourceConfig);
  for (const { locale, helpers, contentDir } of catalog.editions) {
    const { siteUrl, features, blogBasePath } = helpers.runtime;
    const url = new URL(siteUrl);
    if (!/^https?:$/.test(url.protocol) || url.origin !== siteUrl) throw new Error("Use a plain HTTP(S) origin without credentials or a path");
    if (/^(localhost|127\.0\.0\.1|\[::1\]|openblog\.ai|example\.com)$/i.test(url.hostname))
      warnings.push("Check demo/local origin before deployment: " + siteUrl);
    checkPath(blogBasePath || "/");
    const files = [];
    const plan = planMigration(contentDir, catalog.taxonomyRoot, features, sourceConfig.i18n ? maps[locale] : maps, sourceConfig.siteId);
    for (const { file, changes, issues, candidate, cover } of plan) {
      const slug = file.slice(0, -3);
      if (cover?.startsWith("/")) {
        try { await inspectLocalCover(cover); } catch { issues.push("Check cover: " + cover); }
      }
      const canonical = helpers.absoluteUrl(helpers.postPath(slug));
      const oldPath = previous ? checkPath(previous).replace(/\/$/, "") + "/" + slug : undefined;
      if (issues.length || (!migration && changes.length)) errors.push(locale + "/" + file);
      if (candidate && !issues.length) candidates.set(sourceConfig.i18n ? locale + "/" + file : file, candidate);
      files.push({ file, canonical, oldPath, changes, issues });
    }
    reports.push({ locale, origin: siteUrl, index: helpers.blogIndexUrl(),
      sitemap: helpers.absoluteUrl(helpers.blogPath("sitemap.xml")),
      rss: features.rss ? helpers.absoluteUrl(helpers.blogPath("rss.xml")) : null, files });
  }
  if (!migration && errors.length === 0) {
    for (const edition of catalog.editions) errors.push(...checkEditorial(edition.adapter.listPosts(true), edition.config));
    const { publishedRoutes } = await import("@openblog/content/local-md/references");
    const { routes, articles } = publishedRoutes(catalog.editions.map(({ helpers, adapter }) =>
      ({ site: helpers, posts: adapter.listPosts(), search: sourceConfig.discovery?.search })));
    for (const { source, destination } of rules)
      if (routes.has(source) || !articles.has(destination)) errors.push("Invalid redirect: " + source);
  }
  if (output) {
    // Never overwrite a source tree, even when it contains only one article.
    fs.mkdirSync(output);
    for (const [file, candidate] of candidates) {
      const target = path.join(output, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, candidate, { flag: "wx" });
    }
  }
  console.log(JSON.stringify({ mode: migration ? "migration" : "doctor", dryRun: !output,
    candidates: candidates.size, warnings: [...new Set(warnings)], errors, redirects: rules, reports }, null, 2));
  if (errors.length || (args.includes("--release") && warnings.length)) process.exitCode = 1;
}
main().catch(error => { console.error(String(error)); process.exitCode = 1; });

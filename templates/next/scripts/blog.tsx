import React from "react";
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { auditCatalog } from "@openblog/content/local-md/audit";
import { createDatabaseAdapter, createEditions, parseMarkdownFrontmatter } from "@openblog/content/local-md";
import { checkEditorial, validateArticleContent, searchDocuments, search, createPostFrontmatterSchema } from "@openblog/core";

async function main() {
  const [command = "--help", ...args] = process.argv.slice(2);
  if (command === "--help") return { commands: [
    "list [--drafts]", "search <query>", "audit [--strict]", "preview <slug>",
    "draft <new-article.md> [--write]", "All commands accept --locale <tag>."
  ] };
  loadEnvConfig(process.cwd(), false);
  const { sourceConfig } = await import("../src/lib/openblog-config");
  const catalog = createEditions(sourceConfig, process.cwd());
  catalog.checkLayout();
  const pos = args.indexOf("--locale");
  const locale = pos === -1 ? process.env.OPENBLOG_LOCALE ?? catalog.editions[0].locale : args.splice(pos, 2)[1];
  const edition = catalog.editions.find(e => e.locale === locale);
  if (!edition) throw new Error("Unknown locale");
  const { adapter, helpers, contentDir } = edition;
  const value = args[0];
  if (command === "audit") {
    const report = await auditCatalog(catalog, sourceConfig, path.resolve("public"));
    if (report.errors.length || (args.includes("--strict") && report.orphans.length)) process.exitCode = 1;
    return report;
  }
  if (command === "list") return adapter.listPosts(args.includes("--drafts")).map(({ slug, title, draft, date }) =>
    ({ slug, title, date, draft, locale, url: draft ? null : helpers.absoluteUrl(helpers.postPath(slug)) }));
  if (!value || value.startsWith("--")) throw new Error("Expected a query, slug or input path. See --help");
  if (command === "search") return search(searchDocuments(adapter.listPosts()), value)
    .map(({ slug, title, excerpt }) => ({ slug, title, excerpt, path: helpers.postPath(slug) }));
  if (command === "draft") {
    const raw = fs.readFileSync(value, "utf8");
    const { data } = parseMarkdownFrontmatter(raw);
    const post = createPostFrontmatterSchema(helpers.runtime.features).parse(data);
    if (post.draft !== true) throw new Error("Draft import requires explicit draft: true");
    if (post.sites && !post.sites.includes(sourceConfig.siteId ?? "")) throw new Error("Draft excluded from this site");
    const file = path.join(contentDir, post.slug + ".md");
    if (fs.existsSync(file)) throw new Error("Article already exists");
    const candidate = createDatabaseAdapter({
      taxonomyRoot: catalog.taxonomyRoot, locale, siteId: sourceConfig.siteId, features: helpers.runtime.features,
      readRows: () => [{ slug: post.slug, markdown: raw }],
    }).getPost(post.slug, true);
    if (!candidate) throw new Error("Invalid draft");
    const issues = [...checkEditorial([candidate], edition.config), ...validateArticleContent(candidate.content, false)];
    if (adapter.listPosts(true).some(p => (p.translationKey ?? p.slug) === (candidate.translationKey ?? candidate.slug)))
      issues.push("Duplicate translation key");
    if (issues.length) throw new Error(issues.join(", "));
    const write = args.includes("--write");
    if (write) fs.writeFileSync(file, raw, { flag: "wx" });
    return { locale, slug: post.slug, created: write, draft: true };
  }
  if (command === "preview") {
    const post = adapter.getPost(value, true);
    if (!post) throw new Error("Article not found");
    // A local stream only. No preview route, shared cache, or public file.
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: Markdown } = await import("react-markdown");
    const { default: gfm } = await import("remark-gfm");
    const markup = renderToStaticMarkup(<article lang={locale}>
      <small>{post.draft ? "Draft" : "Published"} · {post.date}</small>
      <h1>{post.title}</h1><p>{post.dek}</p>
      <Markdown remarkPlugins={[gfm]} skipHtml>{post.content}</Markdown>
    </article>);
    return { slug: post.slug, draft: post.draft, locale, html:
      '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{max-width:46rem;margin:3rem auto;padding:1rem;font:18px/1.7 system-ui}img,video{max-width:100%}pre{overflow:auto}aside{display:none}</style>' + markup };
  }
  throw new Error("Unknown command. See --help");
}

main().then(result => console.log(JSON.stringify(result, null, 2))).catch(error => {
  console.log(JSON.stringify({ errors: [String(error)] }));
  process.exitCode = 1;
});

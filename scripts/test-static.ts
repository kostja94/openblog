import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-static-"));
const out = path.join(root, "site");
const content = path.join(root, "content/blog");
const source = "templates/next/content";
const origin = "https://example.org";
try {
  for (const dir of ["authors", "categories"]) {
    const target = path.join(root, "content", dir);
    fs.mkdirSync(target, { recursive: true });
    for (const file of fs.readdirSync(path.join(source, dir)))
      fs.copyFileSync(path.join(source, dir, file), path.join(target, file));
  }
  const sample = fs.readFileSync(path.join(source, "blog/how-i-built-openblog-open-source-blog-module.md"), "utf8");
  const cases = [["en", "blog", "first"], ["zh", "zh/blog", "second"]];
  for (const [lang, , slug] of cases) {
    fs.mkdirSync(path.join(content, lang), { recursive: true });
    const article = sample.replace(/^slug:.*$/m, "translationKey: intro\ntopics: [guides]\nseries: { id: course, order: 1 }\nslug: " + slug);
    fs.writeFileSync(path.join(content, lang, slug + ".md"), article);
    for (const [name, flag] of [["draft-only", "draft: true"], ["other-site", "sites: [other]"]]) {
      fs.writeFileSync(path.join(content, lang, name + ".md"),
        sample.replace(/^slug:.*$/m, "slug: " + name).replace("draft: false", flag));
    }
  }
  execFileSync(process.execPath, [process.env.npm_execpath!, "run", "export:static", "--", out], {
    stdio: "inherit", env: { ...process.env, OPENBLOG_SITE_ID: "test", OPENBLOG_LOCALES: "en,zh", OPENBLOG_PREFIX_DEFAULT: "0",
      OPENBLOG_CONTENT_DIR: content, DEPLOY_MODE: "standalone", BLOG_BASE_PATH: "/blog",
      SITE_URL: origin, OPENBLOG_EMBEDDED: "0", OPENBLOG_LOCALE: "en" },
  });
  for (const [lang, route, slug] of cases) {
    const dir = path.join(out, route);
    const html = fs.readFileSync(path.join(dir, slug, "index.html"), "utf8");
    const canonical = [origin, route, slug].join("/");
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(!html.includes(path.basename(root)));
    assert.ok(html.includes('lang="' + lang + '"'));
    assert.ok(html.includes("/_openblog/" + lang + "/_next/static"));
    for (const [, url] of html.matchAll(/(?:src|href)="(\/_openblog\/[^"?]+)/g))
      assert.ok(fs.existsSync(path.join(out, url)), url);
    for (const [other, base, name] of cases)
      assert.ok(html.toLowerCase().includes('hreflang="' + other + '" href="' + [origin, base, name].join("/") + '"'));
    for (const group of ["topic/guides", "series/course"]) {
      const groupHtml = fs.readFileSync(path.join(dir, "collections", group, "index.html"), "utf8");
      assert.ok(groupHtml.includes("CollectionPage") && groupHtml.includes(route + "/" + slug));
    }
    const index = JSON.parse(fs.readFileSync(path.join(dir, "search.json"), "utf8"));
    assert.deepEqual(index.map((row: { slug: string }) => row.slug), [slug]);
    assert.ok(!html.includes("draft-only") && !html.includes("other-site"));
    for (const file of ["sitemap.xml", "rss.xml"])
      assert.ok(fs.readFileSync(path.join(dir, file), "utf8").includes(canonical));
  }
  console.log("Verified localized static pages, alternates, assets and feeds.");
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

// Optional Node 22.13+ headless example. No production database or credentials.
import { DatabaseSync } from "node:sqlite";
import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { createDatabaseAdapter } from "@openblog/content/local-md";

const taxonomyRoot = resolve("content/blog");
const file = readdirSync(taxonomyRoot).find(name => name.endsWith(".md"));
assert.ok(file, "Run this example with the flat sample content");
const db = new DatabaseSync(":memory:");
try {
  db.exec("CREATE TABLE articles(locale TEXT, slug TEXT, markdown TEXT, PRIMARY KEY(locale,slug))");
  db.prepare("INSERT INTO articles VALUES(?,?,?)").run("en", file.slice(0, -3), readFileSync(join(taxonomyRoot, file), "utf8"));
  const query = db.prepare("SELECT slug, markdown FROM articles WHERE locale = ? ORDER BY slug");
  const adapter = createDatabaseAdapter({ taxonomyRoot, locale: "en", readRows: locale => query.all(locale) });
  const post = adapter.getPost(file.slice(0, -3), true);
  assert.equal(post?.locale, "en");
  assert.equal(query.all("zh").length, 0);
  console.log(JSON.stringify({ verified: true, published: adapter.listPosts().length }));
} finally {
  db.close();
}

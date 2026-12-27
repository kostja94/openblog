import { strict as assert } from "node:assert";
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-editor-"));
  const content = path.join(root, "content/blog");
  const cwd = path.resolve("templates/next");
  const env = { ...process.env, OPENBLOG_LOCALES: "", OPENBLOG_LOCALE: "en-US",
    OPENBLOG_SITE_ID: "alpha", OPENBLOG_CONTENT_DIR: content };
  async function command(script: string, ...args: string[]) {
    const { stdout } = await promisify(execFile)(process.execPath, [
      process.env.npm_execpath!, "run", "--silent", script, "--", ...args,
    ], { cwd, env });
    return JSON.parse(stdout);
  }
  try {
    fs.mkdirSync(content, { recursive: true });
    for (const dir of ["authors", "categories"]) {
      const from = path.join(cwd, "content", dir);
      const to = path.join(root, "content", dir);
      fs.mkdirSync(to);
      for (const file of fs.readdirSync(from)) fs.copyFileSync(path.join(from, file), path.join(to, file));
    }
    const raw = fs.readFileSync(path.join(cwd, "content/blog/how-i-built-openblog-open-source-blog-module.md"), "utf8");
    const input = path.join(root, "本地 草稿.md");
    const draft = raw.replace(/^slug:.*$/m, "slug: test-draft").replace("draft: false", "draft: true") + "\n<script>alert(1)</script>\n";
    fs.writeFileSync(input, draft);
    const other = raw.replace(/^slug:.*$/m, "slug: other\nsites: [beta]").replace(/^authors:.*$/m, "author: Staff");
    fs.writeFileSync(path.join(content, "other.md"), other);
    const dry = await command("blog", "draft", input);
    assert.equal(dry.created, false);
    assert.ok(!fs.existsSync(path.join(content, "test-draft.md")));
    const attempts = await Promise.allSettled([command("blog", "draft", input, "--write"), command("blog", "draft", input, "--write")]);
    assert.equal(attempts.filter(a => a.status === "fulfilled").length, 1);
    assert.equal(fs.readFileSync(path.join(content, "test-draft.md"), "utf8"), draft);
    assert.deepEqual(await command("blog", "list"), []);
    assert.deepEqual(await command("blog", "search", "Git"), []);
    const preview = await command("blog", "preview", "test-draft");
    assert.ok(preview.draft && preview.html.includes("noindex") && !preview.html.includes("<script"));
    const out = path.join(root, "review");
    const migration = await command("migrate", "--out", out);
    assert.deepEqual(fs.readdirSync(out), []);
    assert.deepEqual(migration.reports[0].files.map((row: { file: string }) => row.file), ["test-draft.md"]);
    console.log("Verified dry run, concurrent creation, local preview and scoped migration.");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

#!/usr/bin/env tsx
import { checkArchive } from "./check-archive";
import { spawn, spawnSync } from "child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import fs from "fs";
import os from "os";
import path from "path";

const cleanEnv = () => {
  const env: NodeJS.ProcessEnv = { ...process.env, CI: "true", NEXT_TELEMETRY_DISABLED: "1" };
  for (const key of Object.keys(env)) {
    if (/^(OPENBLOG_(?!SMOKE_PREVIEW)|SITE_URL$|DEPLOY_MODE$|BLOG_BASE_PATH$|ASSET_PREFIX$|NODE_PATH$)/i.test(key)) delete env[key];
    if (key.toLowerCase() === "path") env[key] = env[key]?.split(path.delimiter)
      .filter(dir => !/[\\/]node_modules[\\/]\.bin[\\/]?$/i.test(dir)).join(path.delimiter);
  }
  return env;
};

function patchFeaturesAllFalse(configPath: string): void {
  let source = fs.readFileSync(configPath, "utf8");

  const disabledFeaturesBlock = `  features: {
    categories: false,
    tags: false,
    authors: false,
    rss: false,
  },`;

  if (source.includes("features:")) {
    source = source.replace(/  features: \{[\s\S]*?\},/, disabledFeaturesBlock);
  } else {
    source = source.replace(
      "  components: {",
      `${disabledFeaturesBlock}

  components: {`,
    );
  }

  fs.writeFileSync(configPath, source, "utf8");
}

function writeMinimalPost(blogDir: string): void {
  for (const file of fs.readdirSync(blogDir)) {
    if (file.endsWith(".md")) {
      fs.unlinkSync(path.join(blogDir, file));
    }
  }

  fs.writeFileSync(
    path.join(blogDir, "smoke-test.md"),
    `---
title: "Smoke test"
description: "Minimal post for scaffold smoke test verifying create-openblog end-to-end build with all features disabled."
dek: "A minimal article for checking the standalone blog."
excerpt: "Standalone build verification with optional features disabled."
slug: "smoke-test"
date: "2026-01-01"
draft: false
---

# Smoke test

Hello from scaffold smoke test.

## FAQ

### What does this article check?

It verifies the standalone build with optional features disabled.
`,
    "utf8",
  );
}

function runCommand(cwd: string, command: string, args: string[]): void {
  const nodeArgs = command === "npm" ? [process.env.npm_execpath!, ...args] : args;
  const result = spawnSync(process.execPath, nodeArgs, { cwd, stdio: "inherit", env: cleanEnv() });

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}`);
  }
}

async function checkHttp(targetDir: string, subdomain: boolean, disabled = false): Promise<void> {
  const reservation = createServer();
  reservation.listen(0, "127.0.0.1");
  await once(reservation, "listening");
  const address = reservation.address();
  if (!address || typeof address === "string") throw new Error("Cannot reserve HTTP test port");
  const port = address.port;
  await new Promise<void>((resolve, reject) => reservation.close((error) => error ? reject(error) : resolve()));
  const env = cleanEnv();
  const server = spawn(process.execPath, [path.join(targetDir, "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], { cwd: targetDir, env, stdio: ["ignore", "pipe", "pipe"] });
  let logs = "";
  server.stdout?.on("data", (chunk) => { logs += chunk; });
  server.stderr?.on("data", (chunk) => { logs += chunk; });
  let spawnError: Error | undefined;
  server.on("error", (error) => { spawnError = error; });
  const origin = `http://127.0.0.1:${port}`;
  const request = (route: string) => fetch(`${origin}${route}`, { redirect: "manual", signal: AbortSignal.timeout(5000) });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (spawnError || server.exitCode !== null) throw new Error(`Preview failed: ${spawnError?.message ?? logs}`);
      try { await request("/robots.txt"); ready = true; break; } catch { await delay(100); }
    }
    if (!ready) throw new Error(`Preview did not become ready: ${logs}`);
    const base = subdomain ? "" : "/blog";
    const search = await request(base + "/search.json");
    if (search.status !== 200 || (await search.json()).length !== (disabled ? 1 : 13))
      throw new Error("Unexpected search index");
    const routes = disabled ? ["/smoke-test", "/sitemap.xml"] : [`${base}/blogging`, `${base}/api-design`, `${base}/sitemap.xml`, `${base}/rss.xml`, `${base}/hello-world/og.png`, `${base}/page/2`];
    for (const route of routes) {
      const response = await request(route);
      if (response.status !== 200) throw new Error(`HTTP ${route}: expected 200, got ${response.status}`);
      if (route.endsWith("rss.xml") && !(await response.text()).includes("<rss")) throw new Error("RSS payload missing");
      if (route.endsWith("sitemap.xml") && !(await response.text()).includes("<urlset")) throw new Error("Sitemap payload missing");
    }
    if (subdomain) {
      const robots = await (await request("/robots.txt")).text();
      if (!robots.includes("https://smoke.example/sitemap.xml")) throw new Error("Robots advertises wrong sitemap");
      const html = await (await request(disabled ? "/smoke-test" : "/blogging")).text();
      if (!html.includes('lang="zh-CN"')) throw new Error("HTML does not inherit site.locale");
      if (!html.includes('href="https://smoke.example"')) throw new Error("Chrome does not inherit SITE_URL");
      for (const bad of ['href=""', 'href="#readme"', 'href="/blob/main/LICENSE"', "how-i-built-openblog-open-source-blog-module"]) if (html.includes(bad)) throw new Error(`Unexpected demo/dead link: ${bad}`);
    }
    if (disabled && (await request("/rss.xml")).status !== 404) throw new Error("Disabled RSS is still reachable");
    console.log(`✓ Real HTTP routes verified (${subdomain ? "subdomain" : "standalone"}${disabled ? ", features disabled" : ""})`);
  } finally {
    if (server.exitCode === null && server.pid) {
      const stopped = once(server, "exit");
      server.kill();
      await stopped;
    }
  }
}

async function main(): Promise<void> {
  const parentDir = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), "openblog-scaffold-smoke-"));
  const repo = process.cwd();
  const consumer = path.join(parentDir, "consumer");
  const targetDir = path.join(parentDir, "中文 路径", "smoke-blog");
  try {
    const version = JSON.parse(fs.readFileSync(path.join(repo, "package.json"), "utf8")).version;
    const archive = path.join(parentDir, "create-openblog-" + version + ".tgz");
    const packed = spawnSync(process.execPath, [process.env.npm_execpath!, "pack", "--workspace=create-openblog",
      "--pack-destination", parentDir, "--loglevel=error"], { cwd: repo, stdio: "inherit" });
    if (packed.status !== 0 || !fs.existsSync(archive)) throw new Error("Unable to pack the CLI");
    fs.mkdirSync(consumer);
    fs.writeFileSync(path.join(consumer, "package.json"), '{"private":true}');
    runCommand(consumer, "npm", ["install", "--offline", "--no-fund", "--no-audit", archive]);
    const installed = path.join(consumer, "node_modules/create-openblog");
    checkArchive(consumer, archive, "workspace");
    const bin = path.join(installed, "bin/create-openblog.js");
    runCommand(consumer, "node", [bin, targetDir]);
    const lock = JSON.parse(fs.readFileSync(path.join(targetDir, "package-lock.json"), "utf8"));
    if (lock.version !== version) throw new Error("Generated version mismatch");
    for (const name of ["components", "content", "core", "themes"]) {
      const link = lock.packages["node_modules/@openblog/" + name];
      if (!link?.link || link.resolved !== "packages/" + name) throw new Error("External workspace: " + name);
    }
    runCommand(targetDir, "npm", ["ci", "--no-audit", "--no-fund"]);
    runCommand(targetDir, "npm", ["run", "--silent", "blog", "--", "list"]);
    runCommand(targetDir, "npm", ["run", "--silent", "blog", "--", "audit"]);
    runCommand(targetDir, "npm", ["run", "--silent", "doctor"]);
    const samplePath = path.join(targetDir, "content/blog/hello-world.md");
    const sample = fs.readFileSync(samplePath, "utf8") + '\n\n![Architecture](/images/openblog-cover.svg)\n\n[FAQ](#faq)\n\n[Next steps](#next-steps)\n\n[Other article](/blog/pagination-1#content-next-steps)\n';
    fs.writeFileSync(samplePath, sample, "utf8");
    const categoriesDir = path.join(targetDir, "content/categories");
    const starterPath = path.join(categoriesDir, "getting-started.json");
    const starter = JSON.parse(fs.readFileSync(starterPath, "utf8"));
    fs.writeFileSync(path.join(categoriesDir, "knowledge.json"), JSON.stringify({ ...starter, id: "knowledge", slug: "knowledge", name: "Knowledge" }));
    fs.writeFileSync(starterPath, JSON.stringify({ ...starter, parent: "knowledge" }));
    for (let index = 1; index <= 12; index++) {
      const slug = index === 11 ? "blogging" : index === 12 ? "api-design" : `pagination-${index}`;
      fs.writeFileSync(path.join(targetDir, `content/blog/${slug}.md`), sample.replace('slug: "hello-world"', `slug: "${slug}"`).replace('categories: ["getting-started"]', 'categories: ["getting-started", "knowledge"]\narticleType: tutorial'), "utf8");
    }
    runCommand(targetDir, "npm", ["run", "check"]);
    for (const route of ["page/2", "category/getting-started/page/2", "category/knowledge/page/2"]) {
      const html = fs.readFileSync(path.join(targetDir, `.next/server/app/blog/${route}.html`), "utf8");
      if (!html.includes(`rel="canonical" href="http://localhost:3000/blog/${route}"`) || !html.includes('aria-current="page"')) throw new Error(`Missing self-canonical or pagination on ${route}`);
    }

    const articleMarkup = fs.readFileSync(path.join(targetDir, ".next/server/app/blog/hello-world.html"), "utf8");
    if (articleMarkup.match(/id="article-summary"/g)?.length !== 1) {
      throw new Error("Expected the authored Markdown summary to render exactly once");
    }

    if (!fs.existsSync(path.join(targetDir, ".next/server/app/blog/author/editorial-team.html"))) {
      throw new Error("Expected the generated author's independent profile page");
    }
    if (!fs.existsSync(path.join(targetDir, ".next/server/app/blog/category/getting-started.html"))) {
      throw new Error("Expected the generated category's independent archive page");
    }
    const socialImage = fs.readFileSync(path.join(targetDir, ".next/server/app/blog/hello-world/og.png.body"));
    if (socialImage.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" || socialImage.readUInt32BE(16) !== 1200 || socialImage.readUInt32BE(20) !== 630) {
      throw new Error("Expected a real prerendered 1200×630 PNG social image");
    }
    const routes = JSON.parse(fs.readFileSync(path.join(targetDir, ".next/server/app-paths-manifest.json"), "utf8"));
    if (Object.keys(routes).some((route) => route.includes("/tag/"))) {
      throw new Error("Tag archive routes must not be generated");
    }
    await checkHttp(targetDir, false);

    // Config takes priority over a deliberately conflicting deployment environment.
    const configPath = path.join(targetDir, "openblog.config.ts");
    fs.writeFileSync(configPath, fs.readFileSync(configPath, "utf8").replace('locale: "en-US",', 'locale: "zh-CN",\n    deployMode: "subdomain",'), "utf8");
    fs.writeFileSync(path.join(targetDir, ".env.production"), "DEPLOY_MODE=standalone\nSITE_URL=https://smoke.example\n", "utf8");
    const blogDir = path.join(targetDir, "content/blog");
    for (const file of fs.readdirSync(blogDir)) if (file.endsWith(".md")) {
      const postPath = path.join(blogDir, file);
      fs.writeFileSync(postPath, fs.readFileSync(postPath, "utf8").replaceAll("/blog/pagination-1", "/pagination-1"), "utf8");
    }
    runCommand(targetDir, "npm", ["run", "build"]);
    await checkHttp(targetDir, true);

    patchFeaturesAllFalse(path.join(targetDir, "openblog.config.ts"));
    writeMinimalPost(path.join(targetDir, "content/blog"));
    // Exercise production dotenv loading and external subdomain URLs together.
    fs.writeFileSync(path.join(targetDir, ".env.production"), "DEPLOY_MODE=subdomain\nSITE_URL=https://smoke.example\n", "utf8");
    runCommand(targetDir, "npm", ["run", "build"]);
    const subdomainMarkup = fs.readFileSync(path.join(targetDir, ".next/server/app/blog/smoke-test.html"), "utf8");
    if (!subdomainMarkup.includes('property="og:url" content="https://smoke.example/smoke-test"')) {
      throw new Error("Expected production environment variables and subdomain URLs in the built page");
    }
    await checkHttp(targetDir, true, true);

    if (!fs.existsSync(path.join(targetDir, ".next"))) {
      throw new Error("Expected .next output after scaffold build");
    }

    console.log("\n✓ Scaffold smoke test passed\n");
  } finally {
    if (process.env.OPENBLOG_SMOKE_PREVIEW === "true") console.log("Preview project retained at " + targetDir);
    else fs.rmSync(parentDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n✗ Scaffold smoke test failed: ${message}\n`);
  process.exit(1);
});

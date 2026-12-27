import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { createSiteHelpers, localeConfigs, resolveSiteRuntime, redirectRules, checkPath } from "@openblog/core";

async function main() {
  loadEnvConfig(process.cwd(), false);
  const { sourceConfig } = await import("../src/lib/openblog-config");
  const output = path.resolve(process.argv[2] || "out");
  if (fs.existsSync(output)) throw new Error("Choose a new output directory: " + output);
  for (const src of ["public", ".next", "src", "content", "node_modules"]) {
    const relative = path.relative(src, output);
    if (!relative || (!path.isAbsolute(relative) && !relative.startsWith(".." + path.sep)))
      throw new Error("Output overlaps " + src);
  }
  if (fs.existsSync("public/_openblog")) throw new Error("Reserve /_openblog for static assets");
  const sitemaps: string[] = [];
  const locales = localeConfigs(sourceConfig);
  fs.mkdirSync(output);
  function emit(file: string, bytes: string | Buffer) {
    const dest = path.resolve(output, file);
    if (!dest.startsWith(output + path.sep)) throw new Error("Invalid output path: " + file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes, { flag: "wx" });
  }
  function assets(src: string, dest: string) {
    for (const item of fs.readdirSync(src, { withFileTypes: true })) {
      const file = path.join(src, item.name);
      const target = path.join(dest, item.name);
      if (item.isDirectory()) assets(file, target);
      else if (item.isFile()) emit(target, fs.readFileSync(file));
      else throw new Error("Unsupported asset: " + file);
    }
  }
  assets("public", "");
  for (const config of locales) {
    const site = createSiteHelpers(resolveSiteRuntime(config));
    const base = checkPath(site.blogPath()).slice(1);
    const locale = config.site.locale;
    if (!/^[A-Za-z0-9_-]+$/.test(locale)) throw new Error("Unsafe asset locale: " + locale);
    const prefix = "/_openblog/" + encodeURIComponent(locale);
    execFileSync(process.execPath, [process.env.npm_execpath!, "run", "build"], {
      stdio: "inherit", env: { ...process.env, OPENBLOG_LOCALE: locale, ASSET_PREFIX: prefix, OPENBLOG_STATIC: "1" },
    });
    assets(".next/static", prefix.slice(1) + "/_next/static");
    const root = ".next/server/app/blog";
    emit(path.join(base, "index.html"), fs.readFileSync(root + ".html"));
    for (const item of fs.readdirSync(root, { recursive: true, encoding: "utf8" })) {
      const relative = item.replaceAll("\\", "/");
      const bytes = () => fs.readFileSync(path.join(root, item));
      if (relative.endsWith(".html")) emit(path.join(base, relative.slice(0, -5), "index.html"), bytes());
      if ((relative === "search.json.body" && config.discovery?.search) || relative.endsWith("/og.png.body") || relative === "sitemap.xml.body" ||
          (relative === "rss.xml.body" && site.runtime.features.rss))
        emit(path.join(base, relative.slice(0, -5)), bytes());
    }
    for (const name of site.runtime.features.rss ? ["sitemap.xml", "rss.xml"] : ["sitemap.xml"]) {
      if (!fs.existsSync(path.join(output, base, name))) throw new Error("Missing " + name);
    }
    sitemaps.push(site.absoluteUrl(site.blogPath("sitemap.xml")));
  }
  const rules = redirectRules(sourceConfig);
  if (rules.length) emit("_redirects", rules.map(r => [r.source, r.destination, 301].join(" ")).join("\n") + "\n");
  if (!fs.existsSync(path.join(output, "robots.txt")))
    emit("robots.txt", "User-agent: *\nAllow: /\n" + sitemaps.map(url => "Sitemap: " + url).join("\n") + "\n");
  console.log("Static blog ready:", output);
}
main().catch(error => { console.error(error); process.exitCode = 1; });

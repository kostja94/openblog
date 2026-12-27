import fs from "node:fs";
import path from "node:path";

/** Inspect only. Never evaluate host config or install anything in a host. */
export function integrationPlan(target: string) {
  const root = path.resolve(target);
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const present = (file: string) => fs.existsSync(path.join(root, file));
  const app = ["app", "src/app"].find(present);
  const pages = ["pages", "src/pages"].find(present);
  const next = pkg.dependencies?.next ?? pkg.devDependencies?.next;
  const conflicts = [app, pages].filter(Boolean).flatMap(dir =>
    ["blog", "blog.tsx", "blog.jsx", "blog.js", "[...slug]", "[locale]/blog"].map(file => dir + "/" + file))
    .concat(["content/blog", "openblog.config.ts", "packages/core", "packages/content"]).filter(present);
  function inspectGroups(dir: string) {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (!entry.isDirectory() || !/^(\(.+\)|\[.+\])$/.test(entry.name)) continue;
      const group = dir + "/" + entry.name;
      if (present(group + "/blog") && !conflicts.includes(group + "/blog")) conflicts.push(group + "/blog");
      inspectGroups(group);
    }
  }
  if (app) inspectGroups(app);
  const mode = next && app ? "embedded" : "headless";
  return { dryRun: true, mode, next, app, pages, conflicts,
    review: ["Check existing route groups, proxy or middleware, redirects and locale prefixes.",
      "Keep the host layout and validate URLs before switching traffic."],
    steps: mode === "embedded" ? [
      "Create a separate scaffold. Merge workspace dependencies and transpilePackages.",
      "Mount src/app/blog under " + app + "/blog. Adapt @/ imports and paths to the host.",
      "Keep OpenBlogProvider and styles around the blog. Set OPENBLOG_EMBEDDED=1 to omit built-in chrome.",
    ] : [
      "Use local @openblog/core and @openblog/content workspaces with a TypeScript-aware server build.",
      "Call createEditions(config, projectRoot) from @openblog/content/local-md on the server.",
      "Use edition.content, edition.helpers and catalog.languages(post) in the host renderer.",
    ] };
}

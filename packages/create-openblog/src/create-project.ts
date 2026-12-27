import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

import { copyScaffold } from "./scaffold.js";
import { formatSiteName, generateOpenBlogConfig } from "./generate-config.js";
import { generateHelloWorldPost } from "./hello-world-post.js";
import { patchStandalonePaths } from "./patch-standalone.js";
import type { CreateOptions } from "./parse-args.js";
import { resolveOpenBlogRepoRoot } from "./resolve-repo-root.js";
import { writeStandaloneDocs } from "./standalone-docs.js";

const VALID_PRESETS = new Set([
  "openai-monochrome",
  "anthropic-parchment",
  "vercel-geist",
  "linear-lavender-dark",
  "figma-magazine-pastel",
  "stripe-fintech-gradient",
  "product",
  "minimal",
  "editorial",
]);

export interface CreateProjectResult {
  targetDir: string;
  siteName: string;
  installed: boolean;
}

export function createProject(options: CreateOptions): CreateProjectResult {
  if (!VALID_PRESETS.has(options.preset)) {
    throw new Error(
      `Unknown preset "${options.preset}". Valid presets: ${[...VALID_PRESETS].join(", ")}`,
    );
  }

  const repoRoot = resolveOpenBlogRepoRoot();
  const targetDir = path.resolve(process.cwd(), options.dir);

  if (fs.existsSync(targetDir)) {
    throw new Error(`Directory already exists: ${targetDir}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });

  console.log(`Creating OpenBlog project in ${targetDir}...`);

  copyScaffold(repoRoot, targetDir, true);

  fs.copyFileSync(path.join(repoRoot, "LICENSE"), path.join(targetDir, "OPENBLOG-LICENSE"));
  writeStandaloneDocs(repoRoot, targetDir);

  const siteName = formatSiteName(path.basename(targetDir)) || "OpenBlog";
  fs.writeFileSync(
    path.join(targetDir, "openblog.config.ts"),
    generateOpenBlogConfig({ siteName, preset: options.preset }),
    "utf8",
  );

  const blogDir = path.join(targetDir, "content/blog");
  fs.mkdirSync(blogDir, { recursive: true });
  fs.writeFileSync(path.join(blogDir, "hello-world.md"), generateHelloWorldPost(siteName), "utf8");

  const authorsDir = path.join(targetDir, "content/authors");
  fs.mkdirSync(authorsDir, { recursive: true });
  fs.writeFileSync(path.join(authorsDir, "site.json"), JSON.stringify({
    id: "site", slug: "editorial-team", name: siteName, type: "Organization",
  }, null, 2) + "\n", "utf8");

  const categoriesDir = path.join(targetDir, "content/categories");
  fs.mkdirSync(categoriesDir, { recursive: true });
  fs.writeFileSync(path.join(categoriesDir, "getting-started.json"), JSON.stringify({
    id: "getting-started", slug: "getting-started", name: "Getting started",
    intro: `Guides to getting started with ${siteName}.`,
    description: `Explore getting-started articles from ${siteName}. Find practical guidance and take your next step.`,
  }, null, 2) + "\n", "utf8");

  patchStandalonePaths(targetDir);
  updatePackageJson(targetDir, path.basename(targetDir).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "openblog-site");

  let installed = false;
  if (options.install) {
    console.log("\nInstalling dependencies...");
    const result = spawnSync("npm", ["install"], {
      cwd: targetDir,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (result.status !== 0) {
      throw new Error("npm install failed");
    }
    installed = true;
  }

  printNextSteps(targetDir, options.install);

  return { targetDir, siteName, installed };
}

function updatePackageJson(targetDir: string, projectName: string): void {
  const packageJsonPath = path.join(targetDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8")) as Record<string, unknown>;

  pkg.name = projectName;
  pkg.workspaces = ["packages/*"];
  // Standalone sites own the shared components that the upstream root lints separately.
  const scripts = pkg.scripts as Record<string, string>;
  scripts.lint += " packages/components/src";

  fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
}

function printNextSteps(targetDir: string, installed: boolean): void {
  const relativeDir = path.relative(process.cwd(), targetDir) || ".";
  const cdCommand = relativeDir === "." ? "# already in project directory" : `cd "${relativeDir}"`;

  console.log(`
Success! Created OpenBlog project at ${targetDir}

Next steps:
  ${cdCommand}
${installed ? "" : "  npm install\n"}  npm run dev

Open http://localhost:3000/blog and edit content/blog/hello-world.md
Customize openblog.config.ts for theme, features, and site metadata.
`);
}

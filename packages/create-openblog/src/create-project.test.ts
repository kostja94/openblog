import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";

import { createProject } from "./create-project.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("createProject", () => {
  it("scaffolds a standalone project with config and sample post", () => {
    const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-openblog-test-"));
    tempDirs.push(parentDir);

    const projectName = "test-blog";
    const previousCwd = process.cwd();

    try {
      process.chdir(parentDir);
      const result = createProject({
        dir: projectName,
        preset: "vercel-geist",
        install: false,
      });

      expect(result.siteName).toBe("Test Blog");
      expect(fs.existsSync(path.join(result.targetDir, "openblog.config.ts"))).toBe(true);
      expect(fs.existsSync(path.join(result.targetDir, "content/blog/hello-world.md"))).toBe(true);
      expect(fs.existsSync(path.join(result.targetDir, "packages/core/package.json"))).toBe(true);
      expect(fs.existsSync(path.join(result.targetDir, "node_modules"))).toBe(false);
      const generatedPackage = JSON.parse(fs.readFileSync(path.join(result.targetDir, "package.json"), "utf8"));
      expect(generatedPackage.dependencies.next).toBe("16.3.8");
      expect(generatedPackage.dependencies["@next/env"]).toBe("16.3.8");
      expect(generatedPackage.scripts.check).toBe("npm run lint && npm run build");
      expect(generatedPackage.scripts.lint).toContain("biome lint src packages/components/src");
      expect(fs.existsSync(path.join(result.targetDir, "biome.json"))).toBe(true);
      expect(generatedPackage.scripts.build).toContain("npm run verify:output");
      expect(fs.existsSync(path.join(result.targetDir, "scripts/verify-output.ts"))).toBe(true);
      expect(generatedPackage.dependencies).not.toHaveProperty("gray-matter");
      const contentPackage = JSON.parse(fs.readFileSync(path.join(result.targetDir, "packages/content/package.json"), "utf8"));
      expect(contentPackage.dependencies).toHaveProperty("yaml");
      expect(contentPackage.dependencies).not.toHaveProperty("gray-matter");

      const config = fs.readFileSync(path.join(result.targetDir, "openblog.config.ts"), "utf8");
      expect(config).toContain('name: "Test Blog"');
      expect(config).toContain('preset: "vercel-geist"');
      expect(config).toContain("features: {");
      expect(config).toContain("categories: true");
      expect(config).toContain("rss: true");
      expect(config).not.toContain('url: "http://localhost:3000"');
      expect(config).not.toContain("homeUrl:");
      const instructions = fs.readFileSync(path.join(result.targetDir, "AGENTS.md"), "utf8");
      expect(instructions).toContain("## Content root");
      expect(instructions).toContain("## Verification");
      expect(instructions).toContain("BEGIN:nextjs-agent-rules");
      expect(instructions).not.toContain("templates/next/");
      expect(instructions).not.toContain("## Chrome integration");
      expect(fs.readFileSync(path.join(result.targetDir, "FEATURES.md"), "utf8")).not.toContain("../AGENTS.md");
      const readme = fs.readFileSync(path.join(result.targetDir, "README.md"), "utf8");
      expect(readme).toContain("(./AGENTS.md)");
      expect(readme).toContain("(./FEATURES.md)");

      const openblogConfigImport = fs.readFileSync(
        path.join(result.targetDir, "src/lib/openblog-config.ts"),
        "utf8",
      );
      expect(openblogConfigImport).toContain('../../openblog.config"');

      const blogFiles = fs.readdirSync(path.join(result.targetDir, "content/blog")).filter((file) =>
        file.endsWith(".md"),
      );
      expect(blogFiles).toEqual(["hello-world.md"]);
      const sample = fs.readFileSync(path.join(result.targetDir, "content/blog/hello-world.md"), "utf8");
      expect(sample).toContain('dek: "Your first article lives in Git');
      expect(sample).toContain('excerpt: "A first look at your Git-backed blog');
      expect(sample).toContain('authors: ["site"]');
      expect(sample).toContain("## TL;DR");
      expect(sample).not.toMatch(/^tldr:/m);
      expect(sample).toContain('cover: "/images/openblog-cover.svg"');
      expect(fs.existsSync(path.join(result.targetDir, "public/images/openblog-cover.svg"))).toBe(true);
      const authorFiles = fs.readdirSync(path.join(result.targetDir, "content/authors"));
      expect(authorFiles).toEqual(["site.json"]);
      const author = JSON.parse(fs.readFileSync(path.join(result.targetDir, "content/authors/site.json"), "utf8"));
      expect(author).toMatchObject({ id: "site", name: "Test Blog", type: "Organization" });
      expect(fs.readdirSync(path.join(result.targetDir, "content/categories"))).toEqual(["getting-started.json"]);
      const category = JSON.parse(fs.readFileSync(path.join(result.targetDir, "content/categories/getting-started.json"), "utf8"));
      expect(category).toMatchObject({ id: "getting-started", slug: "getting-started", name: "Getting started" });
      expect(fs.existsSync(path.join(result.targetDir, "src/app/blog/tag/[slug]/page.tsx"))).toBe(false);
      const copiedSchema = fs.readFileSync(path.join(result.targetDir, "packages/core/src/types/post.ts"), "utf8");
      expect(copiedSchema).toContain("dek: z.string().trim().min(1),");
      expect(copiedSchema).toContain("excerpt: z.string().trim().min(1),");
    } finally {
      process.chdir(previousCwd);
    }
  });

  it("patches monorepo paths for standalone layout", () => {
    const parentDir = fs.mkdtempSync(path.join(os.tmpdir(), "create-openblog-patch-"));
    tempDirs.push(parentDir);

    const projectName = "patched-blog";
    const previousCwd = process.cwd();

    try {
      process.chdir(parentDir);
      const result = createProject({
        dir: projectName,
        preset: "vercel-geist",
        install: false,
      });

      const tsconfig = fs.readFileSync(path.join(result.targetDir, "tsconfig.json"), "utf8");
      expect(tsconfig).toContain("./openblog.config.ts");
      expect(tsconfig).not.toContain("../../openblog.config.ts");

      const validatePosts = fs.readFileSync(
        path.join(result.targetDir, "scripts/validate-posts.ts"),
        "utf8",
      );
      expect(validatePosts).toContain('path.resolve(__dirname, "../openblog.config.ts")');
      expect(validatePosts).not.toContain('path.resolve(__dirname, "../../../openblog.config.ts")');

      const syncTheme = fs.readFileSync(path.join(result.targetDir, "scripts/sync-theme.ts"), "utf8");
      expect(syncTheme).toContain("const repoRoot = templateRoot;");
      expect(syncTheme).toContain(
        'const inferenceFile = path.join(templateRoot, ".openblog", "theme-inference.json");',
      );
      expect(syncTheme).not.toContain('path.resolve(templateRoot, "../..")');
      expect(syncTheme).toContain('path.join(repoRoot, "packages/components/src")');
      expect(syncTheme).toContain('@source "${componentSource}"');
    } finally {
      process.chdir(previousCwd);
    }
  });
});

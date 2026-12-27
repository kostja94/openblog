import fs from "fs";
import os from "os";
import path from "path";

import { afterEach, describe, expect, it } from "vitest";

import type { ResolvedFeatures } from "@openblog/core";
import { createContentService } from "../types";
import { validateLocalMdContentDir } from "./validate";

import { createLocalMdAdapter } from "./adapter";

const featuresOff: ResolvedFeatures = {
  categories: false,
  tags: true,
  authors: false,
  rss: true,
};

const validFrontmatter = `---
title: Test Post Without Author Or Category
description: This is a test description that meets the minimum length requirement of eighty characters for validation.
dek: "Reader introduction."
excerpt: "Collection summary."
slug: test-post
date: "2024-01-01"
---

# Test Post Without Author Or Category

Body content here.

## FAQ

### What is being tested?

This article tests content validation.
`;

describe("createLocalMdAdapter", () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  function createTempContentDir(content: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-adapter-"));
    tempDirs.push(dir);
    fs.writeFileSync(path.join(dir, "test-post.md"), content, "utf8");
    return dir;
  }

  it("allows missing author and category when features are disabled", () => {
    const contentDir = createTempContentDir(validFrontmatter);
    const adapter = createLocalMdAdapter({ contentDir, features: featuresOff });

    const post = adapter.getPost("test-post");
    expect(post).toBeDefined();
    expect(post?.authors).toEqual([]);
    expect(post?.categories).toEqual([]);
    expect(post?.title).toBe("Test Post Without Author Or Category");
  });
  it("rejects invalid lookup paths before accessing the filesystem", () => {
    const contentDir = createTempContentDir(validFrontmatter);
    const adapter = createLocalMdAdapter({ contentDir, features: featuresOff });
    for (const slug of ["../private", "nested/post", "..\\private", "/absolute", "UPPER", ""]) expect(adapter.getPost(slug)).toBeUndefined();
    expect(adapter.getPost("test-post")).toBeDefined();
  });
  it("keeps TLDR only in the Markdown body and never copies it into collection metadata", () => {
    const source = validFrontmatter + "\n\n## TL;DR\n\n- Authored summary.\n";
    const contentDir = createTempContentDir(source);
    const service = createContentService(createLocalMdAdapter({ contentDir, features: featuresOff }));
    expect(service.getPost("test-post")?.content).toContain("- Authored summary.");
    expect(service.getPost("test-post")).not.toHaveProperty("tldr");
    expect(service.getBlogIndexData().latest[0]).not.toHaveProperty("tldr");
    expect(service.getBlogIndexData().latest[0]?.excerpt).toBe("Collection summary.");
  });

  it("uses only the explicit cover across collection and article metadata, never a body-image fallback", () => {
    const bodyImage = '\n\n![Body diagram](/images/body.png)';
    const contentDir = createTempContentDir(validFrontmatter + bodyImage);
    const adapter = createLocalMdAdapter({ contentDir, features: featuresOff });
    expect(adapter.getPost("test-post")?.coverImage).toBeUndefined();
    fs.writeFileSync(path.join(contentDir, "test-post.md"), validFrontmatter.replace('slug: test-post', 'cover: /images/featured.png\nslug: test-post') + bodyImage);
    adapter.invalidate();
    const service = createContentService(adapter);
    expect(service.getPost("test-post")?.coverImage).toBe("/images/featured.png");
    expect(service.getBlogIndexData().latest[0]?.coverImage).toBe("/images/featured.png");
  });

  it("requires author and category when features are enabled (default)", () => {
    const contentDir = createTempContentDir(validFrontmatter);
    const adapter = createLocalMdAdapter({ contentDir });

    expect(() => adapter.getPost("test-post")).toThrow();
  });
  it("uses the same FAQ body validation for publication checks, while allowing unfinished drafts", () => {
    const missingFaq = validFrontmatter.slice(0, validFrontmatter.indexOf("## FAQ"));
    const contentDir = createTempContentDir(missingFaq);
    expect(validateLocalMdContentDir(contentDir, featuresOff).errors.join(" ")).toContain("authored FAQ");
    fs.writeFileSync(path.join(contentDir, "test-post.md"), missingFaq.replace("slug: test-post", "draft: true\nslug: test-post"));
    expect(validateLocalMdContentDir(contentDir, featuresOff).ok).toBe(true);
  });

  it("carries independent copy through parsing and collection metadata", () => {
    const source = validFrontmatter;
    const contentDir = createTempContentDir(source);
    const service = createContentService(createLocalMdAdapter({ contentDir, features: featuresOff }));
    expect(service.getPost("test-post")).toMatchObject({
      dek: "Reader introduction.", excerpt: "Collection summary.",
    });
    expect(service.getBlogIndexData().featured).toMatchObject({
      dek: "Reader introduction.", excerpt: "Collection summary.",
    });
    expect(service.getBlogIndexData().latest[0]?.excerpt).toBe("Collection summary.");
    expect(validateLocalMdContentDir(contentDir, featuresOff).ok).toBe(true);
  });

  it.each(["dek", "excerpt"])("rejects missing %s in both adapter and validator", (field) => {
    const source = validFrontmatter.replace(new RegExp("^" + field + ":.*\\r?\\n", "m"), "");
    const contentDir = createTempContentDir(source);
    expect(() => createLocalMdAdapter({ contentDir, features: featuresOff }).getPost("test-post")).toThrow();
    expect(validateLocalMdContentDir(contentDir, featuresOff).ok).toBe(false);
  });

  it.each(["dek", "excerpt"])("reports a blank %s in both adapter and validator", (field) => {
    const source = validFrontmatter.replace(new RegExp("^" + field + ":.*$", "m"), `${field}: "  "`);
    const contentDir = createTempContentDir(source);
    expect(() => createLocalMdAdapter({ contentDir, features: featuresOff }).getPost("test-post")).toThrow();
    expect(validateLocalMdContentDir(contentDir, featuresOff).ok).toBe(false);
  });
});

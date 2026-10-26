import { describe, expect, it } from "vitest";

import { postFrontmatterSchema } from "./post";

const validPost = {
  title: "A useful article",
  description: "A search description with enough information to describe the article and meet the existing validation rule.",
  dek: "Reader introduction.",
  excerpt: "Collection summary.",
  slug: "useful-article",
  date: "2026-10-21",
  authors: ["editorial-team"],
  categories: ["guides"],
};

describe("reader copy frontmatter", () => {
  it("keeps article type independent and accepts only unique ordered category IDs", () => {
    const parsed = postFrontmatterSchema.parse({ ...validPost, categories: ["guides", "research"], articleType: "case-study" });
    expect(parsed.categories).toEqual(["guides", "research"]);
    expect(parsed.articleType).toBe("case-study");
    for (const fields of [{ categories: ["guides", "guides"] }, { categories: [] }, { articleType: "split" }, { category: "guides" }]) expect(postFrontmatterSchema.safeParse({ ...validPost, ...fields }).success).toBe(false);
  });
  it("rejects frontmatter TLDR rather than accepting a second summary source", () => {
    for (const tldr of ["A second summary source.", "", null, ["A bullet"]]) {
      const result = postFrontmatterSchema.safeParse({ ...validPost, tldr });
      expect(result.success).toBe(false);
      if (!result.success) expect(result.error.issues[0]?.path).toEqual(["tldr"]);
    }
  });
  it.each(["not-a-date", "2026-02-30", "2026-13-01", "2026-1-01"])("rejects an invalid publication date %s", (date) => {
    expect(postFrontmatterSchema.safeParse({ ...validPost, date }).success).toBe(false);
  });
  it("rejects backwards updates, blank titles and repeated or blank tags", () => {
    for (const fields of [{ updated: "2026-10-20" }, { title: " " }, { tags: [" "] }, { tags: ["Guide", "guide"] }, { tags: ["ＡＩ", "ai"] }]) {
      expect(postFrontmatterSchema.safeParse({ ...validPost, ...fields }).success).toBe(false);
    }
    expect(postFrontmatterSchema.safeParse({ ...validPost, date: "2024-02-29" }).success).toBe(true);
  });
  it.each(["//untrusted.example/image.png", "javascript:alert(1)", "file:///private/image.png"])("rejects unsafe cover source %s", (cover) => {
    expect(postFrontmatterSchema.safeParse({ ...validPost, cover }).success).toBe(false);
  });
  it.each(["dek", "excerpt"])("rejects a missing %s instead of substituting another field", (field) => {
    const result = postFrontmatterSchema.safeParse({ ...validPost, [field]: undefined });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual([field]);
  });

  it("preserves independent copy and trims surrounding whitespace", () => {
    const post = postFrontmatterSchema.parse({
      ...validPost,
      dek: "  Reader introduction.  ",
      excerpt: "  卡片摘要。  ",
    });
    expect(post.dek).toBe("Reader introduction.");
    expect(post.excerpt).toBe("卡片摘要。");
    expect(post.description).toBe(validPost.description);
  });
  it.each(["page", "category", "author"])("rejects navigation-reserved article slug %s", (slug) => {
    const result = postFrontmatterSchema.safeParse({ ...validPost, slug });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((issue) => issue.message.includes("reserved"))).toBe(true);
  });

  it.each(["dek", "excerpt"])("rejects an explicitly blank %s", (field) => {
    const result = postFrontmatterSchema.safeParse({ ...validPost, [field]: " \n " });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual([field]);
  });

  it.each(["dek", "excerpt"])("rejects non-text %s", (field) => {
    expect(postFrontmatterSchema.safeParse({ ...validPost, [field]: ["text"] }).success).toBe(false);
  });
});

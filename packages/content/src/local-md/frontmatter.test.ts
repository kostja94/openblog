import { describe, expect, it } from "vitest";
import { parseMarkdownFrontmatter } from "./frontmatter";

describe("YAML frontmatter", () => {
  it("preserves content and parses strings, lists and folded prose", () => {
    expect(parseMarkdownFrontmatter('---\ntitle: "Hello"\ndate: 2026-10-21\ntags: [blog, guide]\ndek: >-\n  A long\n  introduction.\n---\n\n# Body\n\n---\nKeep this rule.')).toEqual({
      data: { title: "Hello", date: "2026-10-21", tags: ["blog", "guide"], dek: "A long introduction." },
      content: "\n# Body\n\n---\nKeep this rule.",
    });
  });
  it("supports BOM, CRLF and YAML end markers", () => {
    expect(parseMarkdownFrontmatter('\uFEFF---\r\ntitle: Hello\r\n...\r\nBody').content).toBe("Body");
  });
  it("supports ordinary aliases and merge keys", () => {
    expect(parseMarkdownFrontmatter("---\ndefaults: &defaults {title: Hello}\narticle: {<<: *defaults, category: Guide}\n---\nBody").data).toEqual({
      defaults: { title: "Hello" }, article: { title: "Hello", category: "Guide" },
    });
  });
  it("rejects unclosed, malformed and duplicate metadata", () => {
    for (const raw of ["---\ntitle: Hello", "---\ntitle: [\n---\nBody", "---\ntitle: One\ntitle: Two\n---\nBody"]) {
      expect(() => parseMarkdownFrontmatter(raw)).toThrow();
    }
  });
  it("does not enable executable tags or language engines", () => {
    expect(() => parseMarkdownFrontmatter("---js\n({title: process.exit()})\n---\nBody")).toThrow();
    expect(() => parseMarkdownFrontmatter("---\ntitle: !!js/function function() {}\n---\nBody")).toThrow();
  });
  it("bounds YAML alias expansion", () => {
    const yaml = "a: &a [one, two]\nb: &b [*a,*a,*a,*a,*a,*a,*a,*a,*a,*a]\nc: [*b,*b,*b,*b,*b,*b,*b,*b,*b,*b]";
    expect(() => parseMarkdownFrontmatter(`---\n${yaml}\n---\nBody`)).toThrow(/alias/i);
  });
});

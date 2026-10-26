import { describe, expect, it } from "vitest";
import type { Post } from "@openblog/core";
import { createContentService } from "./types";

function post(slug: string, tags: string[]): Post {
  return { slug, tags, title: slug, description: "Search copy", dek: "Introduction", excerpt: "Summary", date: "2026-10-21", authors: [], categories: [], draft: false, readingMinutes: 1, content: "Body" };
}
describe("tag matching without archive slugs", () => {
  it("makes every published item reachable without repeating the featured block on later pages", () => {
    const posts = Array.from({ length: 25 }, (_, index) => post(`post-${index}`, []));
    const service = createContentService({ listPosts: () => posts, getPost: () => undefined });
    const pages = [1, 2, 3].map((page) => service.getBlogIndexData(page));
    expect(pages.flatMap((data) => data.latest.map((item) => item.slug))).toEqual(posts.map((item) => item.slug));
    expect(pages[0]!.featured?.slug).toBe("post-0");
    expect(pages[1]!.featured).toBeNull();
    expect(pages[2]!.pagination?.pageCount).toBe(3);
  });
  it("accepts valid category slugs that also name Object prototype properties", () => {
    const posts = [{ ...post("source", []), categories: [{ id: "constructor", slug: "constructor", name: "Constructor", intro: "Intro", description: "Search" }] }];
    const service = createContentService({ listPosts: () => posts, getPost: () => undefined });
    expect(service.getBlogIndexData().byCategory["constructor"]).toHaveLength(1);
    expect(Object.getPrototypeOf(service.getBlogIndexData().byCategory)).toBe(Object.prototype);
    expect(service.getBlogIndexData().categories).toEqual([{ slug: "constructor", name: "Constructor", count: 1 }]);
  });
  it("does not collapse unrelated non-Latin tags to the same empty slug", () => {
    const posts = [post("source", ["研究"]), post("related", ["研究"]), post("unrelated", ["设计"])];
    const service = createContentService({ listPosts: () => posts, getPost: (slug) => posts.find((item) => item.slug === slug) });
    expect(service.getRelatedPosts(posts[0]!).map((item) => item.slug)).toEqual(["related"]);
    expect(service.getPostsByTag(" 研究 ").map((item) => item.slug)).toEqual(["source", "related"]);
  });
  it("normalizes Unicode width and case without turning punctuation into URL identity", () => {
    const posts = [post("source", ["ＡＩ"]), post("related", ["ai"]), post("other", ["a-i"])];
    const service = createContentService({ listPosts: () => posts, getPost: () => undefined });
    expect(service.getRelatedPosts(posts[0]!).map((item) => item.slug)).toEqual(["related"]);
  });
});

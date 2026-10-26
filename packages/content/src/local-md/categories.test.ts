import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalMdAdapter } from "./adapter";
import { validateLocalMdContentDir } from "./validate";
import { createContentService } from "../types";

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((root) => fs.rmSync(root, { recursive: true, force: true })));
const features = { categories: true, authors: false, tags: true, rss: true };

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-categories-"));
  roots.push(root);
  const blog = path.join(root, "blog");
  const categories = path.join(root, "categories");
  fs.mkdirSync(blog); fs.mkdirSync(categories);
  const record = { id: "guides", slug: "learn", name: "学习指南", intro: "An introduction for readers.", description: "Independent search copy." };
  fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify(record));
  fs.writeFileSync(path.join(blog, "post.md"), `---\ntitle: Test article\ndescription: A sufficiently detailed search description that meets the article metadata validation requirements.\ndek: Reader introduction\nexcerpt: Collection summary\nslug: post\ndate: "2026-10-21"\ncategories: [guides]\ntags: [tutorial]\n---\nBody.\n\n## FAQ\n\n### What is tested?\n\nCategory attribution.`);
  return { blog, categories, record, adapter: createLocalMdAdapter({ contentDir: blog, features }) };
}

describe("category directory", () => {
  it("expands ancestors, preserves direct order and deduplicates overlapping assignments", () => {
    const { adapter, blog, categories, record } = fixture();
    const parent = { ...record, id: "knowledge", slug: "knowledge", name: "Knowledge" };
    fs.writeFileSync(path.join(categories, "knowledge.json"), JSON.stringify(parent));
    fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify({ ...record, parent: "knowledge" }));
    const file = path.join(blog, "post.md");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("categories: [guides]", "categories: [guides, knowledge]\narticleType: tutorial"));
    const post = adapter.getPost("post")!;
    expect(post.categories.map((category) => category.id)).toEqual(["guides", "knowledge"]);
    expect(post.categories[0]!.ancestors?.map((category) => category.id)).toEqual(["knowledge"]);
    expect(post.articleType).toBe("tutorial");
    const service = createContentService(adapter);
    expect(service.getPostsByCategory("knowledge")).toHaveLength(1);
    expect(service.getBlogIndexData().byCategory.knowledge).toHaveLength(1);
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("[guides, knowledge]", "[guides]"));
    expect(service.getPostsByCategory("knowledge")).toHaveLength(1);
  });
  it("rejects dangling parents and cycles instead of producing broken archive trees", () => {
    const { adapter, categories, record } = fixture();
    fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify({ ...record, parent: "missing" }));
    expect(() => adapter.getPost("post")).toThrow(/Unknown parent/);
    fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify({ ...record, parent: "other" }));
    fs.writeFileSync(path.join(categories, "other.json"), JSON.stringify({ ...record, id: "other", slug: "other", parent: "guides" }));
    expect(() => adapter.getPost("post")).toThrow(/cycle/);
  });
  it("resolves independent names, stable IDs, page slugs and separate reader/search copy", () => {
    const { adapter, blog, record } = fixture();
    expect(adapter.getPost("post")).toMatchObject({ categories: [record] });
    const service = createContentService(adapter);
    expect(service.getBlogIndexData().categories).toEqual([{ name: "学习指南", slug: "learn", count: 1 }]);
    expect(service.getPostsByCategory("learn")).toHaveLength(1);
    expect(validateLocalMdContentDir(blog, features).ok).toBe(true);
  });
  it("does not derive a new URL when the display name changes", () => {
    const { adapter, categories, record } = fixture();
    fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify({ ...record, name: "New title" }));
    expect(adapter.getPost("post")).toMatchObject({ categories: [{ name: "New title", slug: "learn" }] });
  });
  it("rejects missing category IDs during reading and validation", () => {
    const { adapter, blog, categories } = fixture();
    fs.unlinkSync(path.join(categories, "guides.json"));
    expect(() => adapter.getPost("post")).toThrow(/Unknown category ID/);
    expect(validateLocalMdContentDir(blog, features).errors.join(" ")).toContain("Unknown category ID");
  });
  it("rejects duplicate page slugs and filename/id mismatches", () => {
    const { adapter, categories, record } = fixture();
    const other = path.join(categories, "other.json");
    fs.writeFileSync(other, JSON.stringify({ ...record, id: "other" }));
    expect(() => adapter.listPosts()).toThrow(/Duplicate category/);
    fs.writeFileSync(other, JSON.stringify({ ...record, id: "wrong", slug: "other" }));
    expect(() => adapter.listPosts()).toThrow(/filename must match id/);
  });
  it("omits disabled category output and excludes draft-only categories from collections", () => {
    const { adapter, blog } = fixture();
    expect(createLocalMdAdapter({ contentDir: blog, features: { ...features, categories: false } }).getPost("post")?.categories).toEqual([]);
    const file = path.join(blog, "post.md");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("categories: [guides]", "draft: true\ncategories: [guides]"));
    expect(createContentService(adapter).getBlogIndexData().categories).toEqual([]);
  });
  it("requires authored category introductions instead of silently filling them", () => {
    const { adapter, categories, record } = fixture();
    fs.writeFileSync(path.join(categories, "guides.json"), JSON.stringify({ ...record, intro: " " }));
    expect(() => adapter.listPosts()).toThrow();
  });
});

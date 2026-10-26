import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalMdAdapter } from "./adapter";
import { validateLocalMdContentDir } from "./validate";
import { createContentService } from "../types";
import { buildAuthorProfileJsonLd, buildBlogPostingJsonLd, buildRssFeed, createSiteHelpers, resolveSiteRuntime } from "@openblog/core";

const roots: string[] = [];
afterEach(() => { roots.splice(0).forEach((root) => fs.rmSync(root, { recursive: true, force: true })); });
function fixture(ids = '["team", "person"]') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-authors-"));
  roots.push(root);
  const blog = path.join(root, "blog");
  const authors = path.join(root, "authors");
  fs.mkdirSync(blog); fs.mkdirSync(authors);
  fs.mkdirSync(path.join(root, "categories"));
  fs.writeFileSync(path.join(root, "categories/guides.json"), JSON.stringify({ id: "guides", slug: "guides", name: "Guides", intro: "Reader introduction.", description: "Search description." }));
  fs.writeFileSync(path.join(authors, "team.json"), JSON.stringify({ id: "team", slug: "editorial", name: "Test Team", type: "Organization" }));
  fs.writeFileSync(path.join(authors, "person.json"), JSON.stringify({ id: "person", slug: "writer", name: "Test Writer", type: "Person" }));
  fs.writeFileSync(path.join(blog, "post.md"), `---\ntitle: Test post\ndescription: This test description is long enough to satisfy the article metadata validation requirements.\ndek: Introduction\nexcerpt: Card summary\nslug: post\ndate: "2026-10-21"\ncategories: [guides]\nauthors: ${ids}\n---\nBody.\n\n## FAQ\n\n### What is tested?\n\nAuthor attribution.`);
  return { root, blog, authors, adapter: createLocalMdAdapter({ contentDir: blog }) };
}

describe("author directory", () => {
  it("resolves ordered identities and finds an article under every credited author's page", () => {
    const { adapter, blog } = fixture();
    expect(adapter.getPost("post")?.authors.map(({ id }) => id)).toEqual(["team", "person"]);
    const service = createContentService(adapter);
    expect(service.getPostsByAuthor("writer")).toHaveLength(1);
    expect(service.getPostsByAuthor("editorial")).toHaveLength(1);
    expect(validateLocalMdContentDir(blog).ok).toBe(true);
  });
  it("rejects unknown references in both reading and validation", () => {
    const { adapter, blog } = fixture('["missing"]');
    expect(() => adapter.getPost("post")).toThrow(/Unknown author ID/);
    expect(validateLocalMdContentDir(blog).errors.join(" ")).toContain("Unknown author ID");
  });
  it("rejects duplicate author references and duplicate page slugs", () => {
    expect(() => fixture('["person", "person"]').adapter.getPost("post")).toThrow();
    const { adapter, authors } = fixture();
    fs.writeFileSync(path.join(authors, "other.json"), JSON.stringify({ id: "other", slug: "writer", name: "Other", type: "Person" }));
    expect(() => adapter.listPosts()).toThrow(/Duplicate author/);
  });
  it("updates display data without deriving a new identity or page address", () => {
    const { adapter, authors } = fixture();
    const profilePath = path.join(authors, "person.json");
    const profile = JSON.parse(fs.readFileSync(profilePath, "utf8"));
    profile.name = "Updated Name";
    fs.writeFileSync(profilePath, JSON.stringify(profile));
    expect(adapter.getPost("post")?.authors[1]).toMatchObject({ id: "person", slug: "writer", name: "Updated Name" });
    const post = adapter.getPost("post")!;
    const site = createSiteHelpers(resolveSiteRuntime({ site: { name: "Test", description: "Test publication", locale: "en-US", url: "https://example.com" }, theme: "minimal", content: { adapter: "local-md", options: { dir: "content/blog" } } }));
    expect(buildBlogPostingJsonLd(post, site).author?.[1]).toEqual(buildAuthorProfileJsonLd(post.authors[1]!, site).mainEntity);
    expect(buildRssFeed([post], site)).toContain("<dc:creator>Updated Name</dc:creator>");
  });
});

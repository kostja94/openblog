import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSiteHelpers, resolveSiteRuntime, type Post, type OpenBlogConfig } from "@openblog/core";
import { publishedRoutes, validatePostReferences } from "./references";
import { inspectLocalCover } from "../../../../templates/next/src/lib/cover-assets";

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((root) => fs.rmSync(root, { recursive: true, force: true })));
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "openblog-references-")); roots.push(root);
  const publicDir = path.join(root, "public"); fs.mkdirSync(publicDir);
  fs.writeFileSync(path.join(publicDir, "diagram.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
  fs.writeFileSync(path.join(publicDir, "manual.pdf"), "test attachment");
  return { root, publicDir, extractTldr: true };
}
function site(mode: "standalone" | "subdomain" = "standalone", base = "/blog") {
  return createSiteHelpers(resolveSiteRuntime({ site: { name: "Test", description: "Test", locale: "en-US", url: "https://example.com", deployMode: mode, blogBasePath: base }, content: { adapter: "local-md", options: { dir: "content/blog" } }, theme: "minimal", features: { categories: false, authors: false, rss: false } } as OpenBlogConfig));
}
function post(slug: string, content: string, draft = false): Post {
  return { slug, content, draft, title: slug, description: "Search copy", dek: "Intro", excerpt: "Summary", date: "2026-10-26", authors: [], categories: [], tags: [], readingMinutes: 1 };
}
describe("published Markdown reference validation", () => {
  it.each(["api", "blog"])("protects root proxy segments without blocking prefixed %s", slug => {
    const posts = [post(slug, "")];
    expect(() => publishedRoutes([{ site: site("subdomain"), posts }])).toThrow("Reserved root route");
    expect(publishedRoutes([{ site: site(), posts }]).articles.has("/blog/" + slug)).toBe(true);
    expect(publishedRoutes([{ site: site("subdomain"), posts: [post(slug, "", true)] }]).articles.size).toBe(0);
  });
  it("checks inline and reference-style images/files without fetching external URLs", async () => {
    const options = fixture(); const inspectImage = vi.fn(async () => undefined);
    const result = await validatePostReferences([post("source", '![Diagram](/diagram.svg?size=2)\n\n![Second][image]\n\n[Manual](/manual.pdf)\n\n![Remote](https://cdn.example.com/not-fetched.png)\n\n[image]: /diagram.svg')], site(), { ...options, inspectImage });
    expect(result.errors).toEqual([]); expect(inspectImage).toHaveBeenCalledTimes(1);
    expect(result.warnings).toEqual([]);
  });
  it("passes percent/hash filenames to image inspection without double decoding", async () => {
    const options = fixture(); fs.writeFileSync(path.join(options.publicDir, "100%#.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    const inspectImage = vi.fn(async (url: string) => {
      const filename = decodeURIComponent(url.split(/[?#]/)[0]!);
      expect(fs.existsSync(path.join(options.publicDir, filename))).toBe(true);
      expect((await inspectLocalCover(url, options.publicDir))?.format).toBe("svg");
    });
    const result = await validatePostReferences([post("source", '![Diagram](/100%25%23.svg)')], site(), { ...options, inspectImage });
    expect(result.errors).toEqual([]);
    expect(inspectImage).toHaveBeenCalledWith("/100%25%23.svg");
  });
  it("blocks missing assets, HTML page image sources, corruption and filesystem escapes", async () => {
    const options = fixture();
    const result = await validatePostReferences([post("source", '![Missing](/missing.png)\n\n![HTML](/blog/source)\n\n![Escape](/%2e%2e%2fsecret.png)\n\n[Missing file](/missing.pdf)')], site(), options);
    expect(result.errors).toHaveLength(4);
    const corrupt = await validatePostReferences([post("source", '![Corrupt](/diagram.svg)')], site(), { ...options, inspectImage: async () => { throw new Error("Corrupt image"); } });
    expect(corrupt.errors.join(" ")).toContain("Corrupt image");
    const outside = path.join(options.root, "outside"); fs.mkdirSync(outside); fs.writeFileSync(path.join(outside, "secret.png"), "private");
    fs.symlinkSync(outside, path.join(options.publicDir, "escape"), "junction");
    const escaped = await validatePostReferences([post("source", '![Escape](/escape/secret.png)')], site(), options);
    expect(escaped.errors.join(" ")).toContain("symlink");
  });
  it("checks published blog routes while leaving host routes and foreign origins alone", async () => {
    const result = await validatePostReferences([post("source", '[Missing](/blog/missing)\n\n[Draft](/blog/draft)\n\n[Host](/docs/setup)\n\n[External](https://other.example/blog/missing)\n\n[Email](mailto:hello@example.com)'), post("draft", "[Not published](/blog/missing)", true)], site(), fixture());
    expect(result.errors).toHaveLength(2);
    expect(result.errors.every((message) => message.startsWith("source.md:"))).toBe(true);
  });
  it("uses actual region anchors across articles and aliases only for same-document fragments", async () => {
    const target = post("target", "## Intro\n\nBody.\n\n## TL;DR\n\n- Summary.\n\n## FAQ\n\n### Why?\n\nAnswer.");
    const source = post("source", '[Good](/blog/target#content-intro)\n\n[FAQ](/blog/target#faq-why)\n\n[Bad](/blog/target#intro)\n\n[Missing](#not-found)');
    const result = await validatePostReferences([source, { ...target, content: target.content + "\n\n[Local](#intro)\n\n[FAQ](#faq)\n\n[Summary](#tl-dr)" }], site(), fixture());
    expect(result.errors).toHaveLength(2);
    expect(result.errors.every((message) => message.startsWith("source.md:"))).toBe(true);
    expect((await validatePostReferences([target, post("source", '[Summary](/blog/target#content-tl-dr)')], site(), { ...fixture(), extractTldr: false })).errors).toEqual([]);
  });
  it("validates subdomain and custom-base URLs, published pagination and disabled routes", async () => {
    const posts = Array.from({ length: 13 }, (_, index) => post(`post-${index}`, "Body."));
    posts[0]!.content = '[Page two](/page/2)\n\n[Bad page](/page/3)\n\n[Feed off](/rss.xml)';
    expect((await validatePostReferences(posts, site("subdomain"), fixture())).errors).toHaveLength(2);
    const result = await validatePostReferences([post("source", '[Missing](/journal/missing)\n\n[Host](/blog/not-managed)')], site("standalone", "/journal"), fixture());
    expect(result.errors).toHaveLength(1);
  });
  it("warns on missing alt text and undefined references, but ignores code examples", async () => {
    const result = await validatePostReferences([post("source", '![](/diagram.svg)\n\n[Read][undefined]\n\n`![Sample](/missing.png)`\n\n```md\n[Example](/blog/missing)\n```')], site(), fixture());
    expect(result.errors).toEqual([]); expect(result.warnings).toHaveLength(2);
  });
});

it("checks alternate-language targets and keeps pagination in the route inventory", async () => {
  const source = post("source", "[Good](/zh/blog/shared#content-good) [Missing](/zh/blog/absent)");
  const inventory = publishedRoutes([
    { site: site(), posts: [source, ...Array.from({ length: 12 }, (_, i) => post("p-" + i, ""))] },
    { site: site("standalone", "/zh/blog"), posts: [post("shared", "## Good")] },
  ]);
  expect(inventory.routes.has("/blog/page/2")).toBe(true);
  const result = await validatePostReferences([source], site(), { ...fixture(), inventory });
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toContain("/zh/blog/absent");
});

it("rejects empty local captions and accepts a WebVTT cue", async () => {
  const options = fixture();
  const item = { ...post("demo", ""), video: { title: "Demo", src: "https://example.org/movie.mp4", captions: "/demo.vtt" } };
  const file = path.join(options.publicDir, "demo.vtt");
  fs.writeFileSync(file, "WEBVTT\n\n");
  expect((await validatePostReferences([item], site(), options)).errors.join(" ")).toContain("WebVTT");
  fs.writeFileSync(file, "WEBVTT\n\n00:00.000 --> 00:02.000\nWelcome\n");
  expect((await validatePostReferences([item], site(), options)).errors).toEqual([]);
});

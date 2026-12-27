import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

afterEach(() => vi.unstubAllEnvs());
const rewrite = (pathname: string) => proxy(new NextRequest(`https://blog.example.com${pathname}`)).headers.get("x-middleware-rewrite");

describe("resolved deployment routing", () => {
  it("uses resolved config even when the raw environment disagrees", () => {
    vi.stubEnv("DEPLOY_MODE", "standalone");
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "subdomain");
    expect(rewrite("/hello?source=test")).toBe("https://blog.example.com/blog/hello?source=test");
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "standalone");
    vi.stubEnv("OPENBLOG_BLOG_BASE_PATH", "/blog");
    vi.stubEnv("DEPLOY_MODE", "subdomain");
    expect(rewrite("/hello")).toBeNull();
  });
  it.each(["/", "/blogging", "/api-design", "/sitemap.xml", "/rss.xml", "/article/og.png", "/category/news/page/2"])("rewrites public path %s", (pathname) => {
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "subdomain");
    vi.stubEnv("FEATURES_RSS", "true");
    expect(rewrite(pathname)).toBe(`https://blog.example.com/blog${pathname === "/" ? "" : pathname}`);
  });
  it.each(["/blog", "/blog/post", "/api", "/api/health", "/_next/static/app.js", "/images/cover.png", "/robots.txt"])("leaves internal/static path %s", (pathname) => {
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "subdomain");
    expect(rewrite(pathname)).toBeNull();
  });
  it.each(["", "/journal", "/zh/blog"])("routes only enabled search at %s", base => {
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", base ? "subdirectory" : "subdomain");
    vi.stubEnv("OPENBLOG_BLOG_BASE_PATH", base);
    vi.stubEnv("OPENBLOG_SEARCH", "true");
    expect(rewrite(base + "/search.json")).toBe("https://blog.example.com/blog/search.json");
    expect(rewrite(base + "/other.json")).toBeNull();
    vi.stubEnv("OPENBLOG_SEARCH", "false");
    expect(rewrite(base + "/search.json")).toBeNull();
  });
  it("keeps disabled RSS unavailable", () => {
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "subdomain");
    vi.stubEnv("FEATURES_RSS", "false");
    expect(rewrite("/rss.xml")).toBeNull();
  });
  it("supports custom public subdirectories with segment boundaries", () => {
    vi.stubEnv("OPENBLOG_DEPLOY_MODE", "subdirectory");
    vi.stubEnv("OPENBLOG_BLOG_BASE_PATH", "/journal");
    expect(rewrite("/journal")).toBe("https://blog.example.com/blog");
    expect(rewrite("/journal/post")).toBe("https://blog.example.com/blog/post");
    expect(rewrite("/journal/rss.xml")).toBe("https://blog.example.com/blog/rss.xml");
    expect(rewrite("/journalistic")).toBeNull();
    expect(rewrite("/")).toBeNull();
    vi.stubEnv("OPENBLOG_BLOG_BASE_PATH", "/blog/journal");
    expect(rewrite("/blog/journal/post")).toBe("https://blog.example.com/blog/post");
    expect(rewrite("/blog/post")).toBeNull();
  });
});

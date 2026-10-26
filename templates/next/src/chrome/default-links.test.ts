import { afterEach, expect, it, vi } from "vitest";
import { createSiteHelpers, resolveSiteRuntime, type OpenBlogConfig } from "@openblog/core";
import { defaultChromeLinks } from "./default-links";

afterEach(() => vi.unstubAllEnvs());
const config: OpenBlogConfig = { site: { name: "Example", description: "Example blog", locale: "en-US" }, content: { adapter: "local-md", options: { dir: "content/blog" } }, theme: { preset: "vercel-geist" } };

it("inherits the deployment origin without demo/dead destinations", () => {
  vi.stubEnv("SITE_URL", "https://example.com");
  const runtime = resolveSiteRuntime(config);
  const defaults = defaultChromeLinks(config, createSiteHelpers(runtime));
  expect(runtime.siteUrl).toBe("https://example.com");
  expect(defaults.header.map(({ href }) => href)).toEqual(["https://example.com", "/blog"]);
  expect(defaults.footer[0].links.map(({ href }) => href)).toEqual(["/blog"]);
  expect(defaults.legal).toEqual([]);
});

it("adds a repository only when explicitly supplied", () => {
  const configured = { ...config, site: { ...config.site, github: "https://github.com/example/blog/" } };
  const defaults = defaultChromeLinks(configured, createSiteHelpers(resolveSiteRuntime(configured)));
  expect(defaults.header.at(-1)?.href).toBe("https://github.com/example/blog");
});

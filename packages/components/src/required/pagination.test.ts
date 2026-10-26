import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getArchivePagination } from "@openblog/core";
import { Pagination } from "./pagination";

describe("pagination navigation", () => {
  it("hides for short lists and uses real links with current-page semantics", () => {
    expect(renderToStaticMarkup(createElement(Pagination, { pagination: getArchivePagination(1), basePath: "/blog" }))).toBe("");
    const html = renderToStaticMarkup(createElement(Pagination, { pagination: getArchivePagination(25, 2), basePath: "/blog/category/guide" }));
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/blog/category/guide"');
    expect(html).toContain('href="/blog/category/guide/page/3"');
    expect(html).not.toContain('href="/blog/category/guide/page/1"');
  });
  it("bounds the number of links even for large archives", () => {
    const html = renderToStaticMarkup(createElement(Pagination, { pagination: getArchivePagination(12000, 500), basePath: "/blog" }));
    expect(html.match(/<a /g)?.length).toBeLessThanOrEqual(6);
    expect(html).toContain('href="/blog/page/1000"');
  });
});

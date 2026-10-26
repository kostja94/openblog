import { describe, expect, it } from "vitest";
import { archivePagePath, getArchivePagination, paginatePosts, parseArchivePage } from "./pagination";

describe("archive pagination", () => {
  it("covers empty, exact-boundary and multi-page collections without loss or duplication", () => {
    expect(getArchivePagination(0).pageCount).toBe(1);
    expect(getArchivePagination(12).pageCount).toBe(1);
    const posts = Array.from({ length: 25 }, (_, index) => index);
    expect([1, 2, 3].flatMap((page) => paginatePosts(posts, page).posts)).toEqual(posts);
    expect(paginatePosts(posts, 3).posts).toEqual([24]);
    expect(() => paginatePosts(posts, 4)).toThrow(RangeError);
  });
  it("rejects invalid URLs and non-canonical page-one aliases", () => {
    for (const value of ["0", "1", "02", "-1", "2.5", "NaN", "9007199254740992", "2e1"]) expect(parseArchivePage(value)).toBeUndefined();
    expect(parseArchivePage("2")).toBe(2);
    expect(archivePagePath("/blog", 1)).toBe("/blog");
    expect(archivePagePath("/blog/category/guide", 2)).toBe("/blog/category/guide/page/2");
    expect(archivePagePath("/", 2)).toBe("/page/2");
    expect(() => getArchivePagination(12, 0)).toThrow(RangeError);
  });
});

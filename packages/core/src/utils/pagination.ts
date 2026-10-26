export const ARCHIVE_PAGE_SIZE = 12;

export interface ArchivePagination {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
}

export function getArchivePagination(total: number, page = 1): ArchivePagination {
  const pageCount = Math.max(1, Math.ceil(total / ARCHIVE_PAGE_SIZE));
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(page) || page < 1 || page > pageCount) {
    throw new RangeError("Archive page is out of range");
  }
  return { page, pageCount, total, pageSize: ARCHIVE_PAGE_SIZE };
}

/** First pages use the base URL; additional pages have their own crawlable path. */
export function archivePagePath(basePath: string, page: number): string {
  if (!Number.isSafeInteger(page) || page < 1) throw new RangeError("Invalid archive page");
  return page === 1 ? basePath : `${basePath.replace(/\/$/, "")}/page/${page}`;
}

export function parseArchivePage(value: string): number | undefined {
  if (!/^[1-9]\d*$/.test(value)) return undefined;
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 1 ? page : undefined;
}

export function paginatePosts<T>(posts: T[], page = 1) {
  const pagination = getArchivePagination(posts.length, page);
  return { posts: posts.slice((page - 1) * pagination.pageSize, page * pagination.pageSize), pagination };
}

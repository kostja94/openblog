"use client";

import Link from "next/link";
import { archivePagePath, type ArchivePagination } from "@openblog/core";
import { obBorder, obHoverBorder, obMuted, obText } from "../tokens";

export function Pagination({ pagination, basePath }: { pagination: ArchivePagination; basePath: string }) {
  const { page, pageCount } = pagination;
  if (pageCount <= 1) return null;
  const linkClass = `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm ${obBorder} ${obText} ${obHoverBorder} focus-visible:outline-2 focus-visible:outline-offset-4`;
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
  return (
    <nav aria-label="Article pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? <Link className={linkClass} href={archivePagePath(basePath, page - 1)} rel="prev" aria-label="Previous page">Previous</Link> : null}
      {pages.map((value, index) => <span className="inline-flex items-center gap-2" key={value}>
        {index > 0 && value - pages[index - 1]! > 1 ? <span aria-hidden="true" className={obMuted}>…</span> : null}
        {value === page ? <span aria-current="page" aria-label={`Page ${value}`} className={`${linkClass} font-semibold bg-[var(--ob-color-surface)]`}>{value}</span>
          : <Link className={linkClass} href={archivePagePath(basePath, value)} aria-label={`Page ${value}`}>{value}</Link>}
      </span>)}
      {page < pageCount ? <Link className={linkClass} href={archivePagePath(basePath, page + 1)} rel="next" aria-label="Next page">Next</Link> : null}
      <span className={`w-full text-center text-sm ${obMuted}`}>Page {page} of {pageCount}</span>
    </nav>
  );
}

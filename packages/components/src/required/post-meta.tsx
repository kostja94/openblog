"use client";

import { BlogLink as Link } from "../blog-link";

import { formatPostDate, ARTICLE_TYPE_LABELS, type AuthorProfile, type PostMeta } from "@openblog/core";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { obHoverText, obMuted } from "../tokens";

export function PostMetaRow({
  authors,
  date,
  updated,
  readingMinutes,
  showAuthor = true,
  articleType,
}: {
  authors: AuthorProfile[];
  date: string;
  updated?: string;
  readingMinutes: number;
  showAuthor?: boolean;
  articleType?: PostMeta["articleType"];
}) {
  const { features } = useOpenBlog();
  const site = useSiteHelpers();

  return (
    <div className={`mt-4 flex flex-wrap items-center gap-3 text-sm ${obMuted}`}>
      {articleType ? <span>{ARTICLE_TYPE_LABELS[articleType]}</span> : null}
      {showAuthor && features.authors && authors.length > 0 ? (
        <>
          {authors.map((author) => (
            <Link
              key={author.id}
              href={site.authorPath(author.slug)}
              className={obHoverText}
            >
              {author.name}
            </Link>
          ))}
          <span aria-hidden="true">·</span>
        </>
      ) : null}
      <time dateTime={date}>{formatPostDate(date)}</time>
      {updated && updated !== date ? (
        <>
          <span aria-hidden="true">·</span>
          <span>Updated {formatPostDate(updated)}</span>
        </>
      ) : null}
      <span aria-hidden="true">·</span>
      <span>{readingMinutes} min read</span>
    </div>
  );
}

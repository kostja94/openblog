"use client";

import { BlogLink as Link } from "../blog-link";

import {
  ARTICLE_TYPE_LABELS, formatPostDate,
  getPostExcerpt,
  type PostMeta,
} from "@openblog/core";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { FeaturedImage } from "./featured-image";
import { obHoverText, obMuted, obText } from "../tokens";

export function PostCard({ post }: { post: PostMeta }) {
  const { features } = useOpenBlog();
  const site = useSiteHelpers();

  return (
    <article className="ob-post-card min-w-0 p-6 shadow-sm transition [overflow-wrap:anywhere]">
      {post.coverImage ? <Link href={site.postPath(post.slug)} aria-label={`Read ${post.title}`} className="mb-5 block">
        <FeaturedImage src={post.coverImage} alt="" placement="card" className="mt-0 rounded-lg" />
      </Link> : null}
      <div className={`flex flex-wrap items-center gap-2 text-sm ${obMuted}`}>
        {features.categories ? post.categories.map((category) => <Link key={category.id} href={site.categoryPath(category.slug)} className={`font-medium ${obText} ${obHoverText}`}>{category.name}</Link>) : null}
        {post.articleType ? <span>{ARTICLE_TYPE_LABELS[post.articleType]}</span> : null}
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
      </div>
      <h2 className={`mt-3 text-xl font-semibold tracking-tight ${obText}`}>
        <Link href={site.postPath(post.slug)} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className={`mt-3 text-sm leading-6 ${obMuted}`}>
        {getPostExcerpt(post.excerpt)}
      </p>
      <div className={`mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm ${obMuted}`}>
        {features.authors && post.authors.length > 0 ? (
          <>
            {post.authors.map((author) => <Link
              key={author.id}
              href={site.authorPath(author.slug)}
              className={obHoverText}
            >
              {author.name}
            </Link>)}
            <span>·</span>
          </>
        ) : null}
        <span>{post.readingMinutes} min read</span>
      </div>
    </article>
  );
}

"use client";

import { BlogLink as Link } from "../blog-link";

import { ARTICLE_TYPE_LABELS, formatPostDate, type PostMeta } from "@openblog/core";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { FeaturedImage } from "./featured-image";
import {
  obHoverText,
  obMuted,
  obPrimary,
  obPrimaryFg,
  obText,
} from "../tokens";

export function FeaturedPost({ post }: { post: PostMeta }) {
  const { features } = useOpenBlog();
  const site = useSiteHelpers();

  return (
    <section className={`ob-featured min-w-0 p-8 [overflow-wrap:anywhere] sm:p-10 ${post.coverImage ? "grid items-center gap-8 lg:grid-cols-2" : ""}`}>
      {post.coverImage ? <Link href={site.postPath(post.slug)} aria-label={`Read ${post.title}`} className="block">
        <FeaturedImage src={post.coverImage} alt="" priority className="mt-0" />
      </Link> : null}
      <div className="min-w-0">
      <p className={`text-sm font-medium uppercase tracking-[0.2em] ${obMuted}`}>
        Featured
      </p>
      <div className={`mt-4 flex flex-wrap items-center gap-2 text-sm ${obMuted}`}>
        {features.categories ? post.categories.map((category) => <Link key={category.id} href={site.categoryPath(category.slug)} className={`font-medium ${obText} ${obHoverText}`}>{category.name}</Link>) : null}
        {post.articleType ? <span>{ARTICLE_TYPE_LABELS[post.articleType]}</span> : null}
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
      </div>
      <h2 className={`mt-4 max-w-3xl text-3xl font-semibold tracking-tight ${obText} sm:text-4xl`}>
        <Link href={site.postPath(post.slug)} className="hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className={`mt-4 max-w-2xl text-lg leading-8 ${obMuted}`}>
        {post.excerpt}
      </p>
      <div className="mt-6">
        <Link
          href={site.postPath(post.slug)}
          className={`inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium ${obPrimary} ${obPrimaryFg} hover:opacity-90`}
        >
          Read article
        </Link>
      </div>
      </div>
    </section>
  );
}

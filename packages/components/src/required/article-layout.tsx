"use client";

import type { ReactNode } from "react";
import { ReadingProgress } from "../optional/discovery";
import { BlogLink } from "../blog-link";
import { collectionPath, extractArticleSections, extractToc, getArticleBreadcrumbItems, type AdjacentPosts, type Post, type PostMeta } from "@openblog/core";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { obBorderB, obBorderT, obText } from "../tokens";
import { AuthorBox } from "../optional/author-box";
import { PrevNext } from "../optional/prev-next";
import { ShareBar } from "../optional/share-bar";
import { TagsList } from "../optional/tags-list";
import { TldrBlock } from "../optional/tldr-block";
import { Toc } from "../optional/toc";
import { BlogShell } from "./blog-shell";
import { Breadcrumbs } from "./breadcrumbs";
import { CategoryBadge } from "./category-badge";
import { FaqSection } from "./faq-section";
import { FeaturedImage } from "./featured-image";
import { MarkdownContent } from "./markdown-content";
import { PostCard } from "./post-card";
import { PostDek } from "./post-dek";
import { PostMetaRow } from "./post-meta";
import { PostTitle } from "./post-title";

export type ArticleSlots = Partial<Record<"beforeArticle" | "afterHeader" | "afterIntroduction" |
  "articleSidebar" | "afterArticle" | "afterRelatedPosts" | "customFields", ReactNode>>;

export type ArticleLayoutProps = {
  slots?: ArticleSlots;
  seriesPosts?: PostMeta[];
  post: Post;
  pageUrl: string;
  relatedPosts?: PostMeta[];
  latestPosts?: PostMeta[];
  adjacentPosts?: AdjacentPosts;
};

export function ArticleLayout({ post, pageUrl, slots = {}, seriesPosts = [], relatedPosts = [], latestPosts = [], adjacentPosts = { prev: null, next: null } }: ArticleLayoutProps) {
  const { config, optional, required, features } = useOpenBlog();
  const site = useSiteHelpers();
  const sections = extractArticleSections(post.content, optional.tldr);
  const tocItems = optional.toc ? extractToc(sections.body, "content-") : [];
  if (optional.toc && sections.faq) tocItems.push({ id: "article-faq", title: sections.faq.title, level: 2 });
  const shareInHero = config.article?.sharePlacement === "hero";
  const custom = post.kind ? config.contentTypes?.[post.kind] : undefined;
  const hasSidebar = Boolean(slots.articleSidebar) || tocItems.length > 0 || (optional.shareBar && !shareInHero);
  const splitHero = (config.article?.heroLayout ?? "split") === "split" && required.featuredImage && Boolean(post.coverImage);
  const breadcrumbItems = getArticleBreadcrumbItems(post.title, post.slug, undefined, undefined, site)
    .map(({ name, path }) => ({ name, href: path }));
  const latest = latestPosts.filter((item) => item.slug !== post.slug);

  return (
    <BlogShell className="py-10 lg:py-14">
      {slots.beforeArticle}
      <article>
        {config.discovery?.progress && <ReadingProgress />}
        {required.breadcrumbs ? <Breadcrumbs items={breadcrumbItems} /> : null}
        <header className={`mt-8 pb-10 ${obBorderB} ${splitHero ? "grid items-center gap-8 lg:grid-cols-2 lg:gap-12" : ""}`}>
          <div className="min-w-0 max-w-3xl">
            {features.categories ? <div className="flex flex-wrap gap-2">{post.categories.map((category) => <CategoryBadge key={category.id} category={category.name} slug={category.slug} />)}</div> : null}
            {required.postTitle ? <PostTitle>{post.title}</PostTitle> : null}
            {required.postDek ? <PostDek>{post.dek}</PostDek> : null}
            {slots.afterIntroduction}
            {required.postMeta ? <PostMetaRow authors={post.authors} articleType={post.articleType} showAuthor={features.authors} date={post.date} updated={post.updated} readingMinutes={post.readingMinutes} /> : null}
            {optional.shareBar && shareInHero ? <ShareBar url={pageUrl} title={post.title} /> : null}
          </div>
          {required.featuredImage && post.coverImage ? <FeaturedImage src={post.coverImage} alt={post.title} priority className={splitHero ? "mt-0" : "mt-8"} /> : null}
        </header>
        {slots.afterHeader}
        {(post.topics?.length || post.kind || post.series) ? <nav className="mt-5 flex flex-wrap gap-4 text-sm" aria-label="Collections">
          {post.topics?.map(id => <BlogLink className="underline" key={id} href={site.blogPath(collectionPath("topic", id))}>#{id}</BlogLink>)}
          {post.kind && <BlogLink className="underline" href={site.blogPath(collectionPath("kind", post.kind))}>{custom?.label ?? post.kind}</BlogLink>}
          {post.series && <BlogLink className="underline" href={site.blogPath(collectionPath("series", post.series.id))}>{post.series.id} · {post.series.order}</BlogLink>}
        </nav> : null}

        <div className={`mt-10 ${hasSidebar ? "grid gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16" : ""}`}>
          {hasSidebar ? (
            <aside aria-label="Article navigation and sharing" className="min-w-0 lg:col-start-2 lg:row-start-1">
              <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                {slots.articleSidebar}
                {tocItems.length > 0 ? <Toc items={tocItems} /> : null}
                {optional.shareBar && !shareInHero ? <ShareBar url={pageUrl} title={post.title} /> : null}
              </div>
            </aside>
          ) : null}
          <div className="min-w-0 max-w-3xl lg:col-start-1 lg:row-start-1">
            {post.video && <figure className="mb-8">
              <video controls crossOrigin={post.video.captions.startsWith("/") ? undefined : "anonymous"} preload="metadata" aria-label={post.video.title} className="w-full rounded-lg"
                poster={post.video.poster ?? post.coverImage} src={post.video.src}>
                <track default kind="captions" src={post.video.captions} srcLang={site.runtime.site.locale} />
              </video>
              <figcaption className="mt-2 text-sm"><a className="underline" href={post.video.src}>{post.video.title}</a></figcaption>
            </figure>}
            {slots.customFields ?? (custom && post.fields && <dl className="mb-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              {Object.entries(custom.fields).map(([id, label]) => <div className="contents" key={id}>
                <dt className="font-semibold">{label}</dt><dd className="break-words">{post.fields?.[id]}</dd></div>)}
            </dl>)}
            {optional.tldr && sections.tldr ? <TldrBlock content={sections.tldr} headingLinks={sections.links} /> : null}
            {required.markdown ? <MarkdownContent content={sections.body} headingPrefix="content-" headingLinks={sections.links} className="mt-8" /> : null}
            {sections.faq ? <FaqSection {...sections.faq} headingLinks={sections.links} /> : null}
            {slots.afterArticle}
            {seriesPosts.length > 0 && <nav aria-label="Series" className="my-8">
              <h2 className="font-semibold">{post.series?.id}</h2>
              <ol className="mt-3 space-y-2">{seriesPosts.map(item => <li key={item.slug}>
                <BlogLink className="hover:underline" aria-current={post.slug === item.slug ? "page" : undefined}
                  href={site.postPath(item.slug)}>{item.series?.order}. {item.title}</BlogLink>
              </li>)}</ol>
            </nav>}
            {optional.tagsList ? <TagsList tags={post.tags} /> : null}
            {optional.authorBox ? post.authors.map((author) => <AuthorBox key={author.id} author={author} />) : null}
            {optional.prevNext ? <PrevNext prev={adjacentPosts.prev} next={adjacentPosts.next} /> : null}
          </div>
        </div>

        {optional.relatedPosts && relatedPosts.length > 0 ? <ArticleRecommendations title="Related articles" posts={relatedPosts} /> : null}
        {optional.latestPosts && latest.length > 0 ? <ArticleRecommendations title="Latest articles" posts={latest} /> : null}
        {slots.afterRelatedPosts}
      </article>
    </BlogShell>
  );
}

function ArticleRecommendations({ title, posts }: { title: string; posts: PostMeta[] }) {
  return (
    <section aria-label={title} className={`mt-16 pt-10 ${obBorderT}`}>
      <h2 className={`text-2xl font-semibold tracking-tight ${obText}`}>{title}</h2>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((post) => <PostCard key={post.slug} post={post} />)}
      </div>
    </section>
  );
}

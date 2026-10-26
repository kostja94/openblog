"use client";

import { extractArticleSections, extractToc, getArticleBreadcrumbItems, type AdjacentPosts, type Post, type PostMeta } from "@openblog/core";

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

type ArticleLayoutProps = {
  post: Post;
  pageUrl: string;
  relatedPosts?: PostMeta[];
  latestPosts?: PostMeta[];
  adjacentPosts?: AdjacentPosts;
};

export function ArticleLayout({ post, pageUrl, relatedPosts = [], latestPosts = [], adjacentPosts = { prev: null, next: null } }: ArticleLayoutProps) {
  const { config, optional, required, features } = useOpenBlog();
  const site = useSiteHelpers();
  const sections = extractArticleSections(post.content, optional.tldr);
  const tocItems = optional.toc ? extractToc(sections.body, "content-") : [];
  if (optional.toc && sections.faq) tocItems.push({ id: "article-faq", title: sections.faq.title, level: 2 });
  const shareInHero = config.article?.sharePlacement === "hero";
  const hasSidebar = tocItems.length > 0 || (optional.shareBar && !shareInHero);
  const splitHero = (config.article?.heroLayout ?? "split") === "split" && required.featuredImage && Boolean(post.coverImage);
  const breadcrumbItems = getArticleBreadcrumbItems(post.title, post.slug, undefined, undefined, site)
    .map(({ name, path }) => ({ name, href: path }));
  const latest = latestPosts.filter((item) => item.slug !== post.slug);

  return (
    <BlogShell className="py-10 lg:py-14">
      <article>
        {required.breadcrumbs ? <Breadcrumbs items={breadcrumbItems} /> : null}
        <header className={`mt-8 pb-10 ${obBorderB} ${splitHero ? "grid items-center gap-8 lg:grid-cols-2 lg:gap-12" : ""}`}>
          <div className="min-w-0 max-w-3xl">
            {features.categories ? <div className="flex flex-wrap gap-2">{post.categories.map((category) => <CategoryBadge key={category.id} category={category.name} slug={category.slug} />)}</div> : null}
            {required.postTitle ? <PostTitle>{post.title}</PostTitle> : null}
            {required.postDek ? <PostDek>{post.dek}</PostDek> : null}
            {required.postMeta ? <PostMetaRow authors={post.authors} articleType={post.articleType} showAuthor={features.authors} date={post.date} updated={post.updated} readingMinutes={post.readingMinutes} /> : null}
            {optional.shareBar && shareInHero ? <ShareBar url={pageUrl} title={post.title} /> : null}
          </div>
          {required.featuredImage && post.coverImage ? <FeaturedImage src={post.coverImage} alt={post.title} priority className={splitHero ? "mt-0" : "mt-8"} /> : null}
        </header>

        <div className={`mt-10 ${hasSidebar ? "grid gap-10 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-16" : ""}`}>
          {hasSidebar ? (
            <aside aria-label="Article navigation and sharing" className="min-w-0 lg:col-start-2 lg:row-start-1">
              <div className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                {tocItems.length > 0 ? <Toc items={tocItems} /> : null}
                {optional.shareBar && !shareInHero ? <ShareBar url={pageUrl} title={post.title} /> : null}
              </div>
            </aside>
          ) : null}
          <div className="min-w-0 max-w-3xl lg:col-start-1 lg:row-start-1">
            {optional.tldr && sections.tldr ? <TldrBlock content={sections.tldr} headingLinks={sections.links} /> : null}
            {required.markdown ? <MarkdownContent content={sections.body} headingPrefix="content-" headingLinks={sections.links} className="mt-8" /> : null}
            {sections.faq ? <FaqSection {...sections.faq} headingLinks={sections.links} /> : null}
            {optional.tagsList ? <TagsList tags={post.tags} /> : null}
            {optional.authorBox ? post.authors.map((author) => <AuthorBox key={author.id} author={author} />) : null}
            {optional.prevNext ? <PrevNext prev={adjacentPosts.prev} next={adjacentPosts.next} /> : null}
          </div>
        </div>

        {optional.relatedPosts && relatedPosts.length > 0 ? <ArticleRecommendations title="Related articles" posts={relatedPosts} /> : null}
        {optional.latestPosts && latest.length > 0 ? <ArticleRecommendations title="Latest articles" posts={latest} /> : null}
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

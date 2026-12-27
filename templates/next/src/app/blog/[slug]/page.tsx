import type { Metadata } from "next";
import { toMeta } from "@openblog/content";
import { notFound } from "next/navigation";

import { ArticleLayout, JsonLd } from "@openblog/components";
import { buildFaqJsonLd, resolveFeatures, resolveOptionalComponents, getPostSocialImage } from "@openblog/core";

import { absoluteUrl, authorPath, postPath } from "@/config/site";
import { config, siteHelpers } from "@/lib/openblog-config";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  getArticleBreadcrumbItems,
} from "@/lib/schema";
import { getAdjacentPosts, getAllPosts, getPostBySlug, getRelatedPosts } from "@/lib/posts";

import { articleSlots } from "@/lib/article-slots";
import { catalog } from "@/lib/content";

const features = resolveFeatures(config);

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const { getAllPosts } = await import("@/lib/posts");
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return {};
  }

  const canonical = absoluteUrl(postPath(post.slug));
  const ogImage = getPostSocialImage(post, siteHelpers);

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical, languages: catalog.languages(post) },
    openGraph: {
      title: post.title,
      description: post.description,
      url: canonical,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      ...(features.authors && post.authors.length ? { authors: post.authors.map((author) => absoluteUrl(authorPath(author.slug))) } : {}),
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: post.title,
      description: post.description,
      ...(ogImage ? { images: [ogImage.url] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const languages = catalog.languages(post);
  const pageUrl = absoluteUrl(postPath(post.slug));
  const optional = resolveOptionalComponents(config);
  const relatedPosts = optional.relatedPosts ? getRelatedPosts(post) : [];
  const latestPosts = optional.latestPosts ? getAllPosts().filter((item) => item.slug !== slug).slice(0, 3).map(toMeta) : [];
  const adjacentPosts = optional.prevNext ? getAdjacentPosts(slug) : { prev: null, next: null };
  const faqSchema = buildFaqJsonLd(post, siteHelpers);
  const breadcrumbs = getArticleBreadcrumbItems(
    post.title,
    post.slug,
  );

  return (
    <>
      <JsonLd
        data={[
          buildBlogPostingJsonLd(post),
          buildBreadcrumbJsonLd(breadcrumbs),
          ...(faqSchema ? [faqSchema] : []),
        ]}
      />
      {languages && <nav aria-label="Languages" className="flex justify-center gap-4 py-3">
        {Object.entries(languages).map(([locale, url]) => (
          <a key={locale} lang={locale} hrefLang={locale} href={url}
            aria-current={locale === post.locale ? "page" : undefined}>{locale}</a>
        ))}
      </nav>}
      <ArticleLayout
        post={post}
        pageUrl={pageUrl}
        slots={articleSlots(post)}
        seriesPosts={post.series ? getAllPosts().filter(item => item.series?.id === post.series?.id)
          .sort((a, b) => a.series!.order - b.series!.order).map(toMeta) : []}
        relatedPosts={relatedPosts}
        latestPosts={latestPosts}
        adjacentPosts={adjacentPosts}
      />
    </>
  );
}

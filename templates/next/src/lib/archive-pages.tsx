import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleSearch, BlogLink, BlogIndex, BlogShell, CategoryArchive, JsonLd } from "@openblog/components";
import { collections, archivePagePath, buildBlogIndexJsonLd, buildCategoryCollectionJsonLd, getArchivePagination, paginatePosts, resolveFeatures } from "@openblog/core";
import { absoluteUrl, blogPath, categoryPath, site } from "@/config/site";
import { config, siteHelpers } from "@/lib/openblog-config";
import { getAllPosts, getBlogIndexData, getPostsByCategory, getPublishedCategories } from "@/lib/posts";
import { buildBreadcrumbJsonLd, getCategoryBreadcrumbItems } from "@/lib/schema";

export function blogArchiveMetadata(page = 1): Metadata {
  if (page > getArchivePagination(getAllPosts().length).pageCount) notFound();
  const title = page === 1 ? "Blog" : `Blog — Page ${page}`;
  const canonical = absoluteUrl(archivePagePath(blogPath(), page));
  return { title, description: site.description, alternates: { canonical },
    openGraph: { title: `${title} | ${site.name}`, description: site.description, url: canonical, siteName: site.name, type: "website" } };
}

export function BlogArchivePage({ page = 1 }: { page?: number }) {
  if (page > getArchivePagination(getAllPosts().length).pageCount) notFound();
  const data = getBlogIndexData(page);
  const groups = collections(getAllPosts());
  return <BlogShell className="py-10 lg:py-14"><BlogIndex data={data} discovery={<>
    {config.discovery?.search && <ArticleSearch />}
    {groups.length > 0 && <nav aria-label="Collections" className="flex flex-wrap gap-3">
      {groups.map(group => <BlogLink key={group.path} href={blogPath(group.path)}
        className="rounded-full border border-[var(--ob-color-border)] px-4 py-2 text-sm hover:underline">
        {group.kind === "kind" ? config.contentTypes?.[group.id]?.label : group.kind + " · " + group.id} ({group.posts.length})
      </BlogLink>)}
    </nav>}
  </>} /><JsonLd data={buildBlogIndexJsonLd(data, siteHelpers)} /></BlogShell>;
}

function getCategoryArchive(slug: string, page: number) {
  if (!resolveFeatures(config).categories) notFound();
  const category = getPublishedCategories().find((item) => item.slug === slug);
  const posts = getPostsByCategory(slug);
  if (!category || !posts.length || page > getArchivePagination(posts.length).pageCount) notFound();
  return { category, ...paginatePosts(posts, page) };
}

export function categoryArchiveMetadata(slug: string, page = 1): Metadata {
  const { category } = getCategoryArchive(slug, page);
  const title = page === 1 ? category.name : `${category.name} — Page ${page}`;
  const canonical = absoluteUrl(archivePagePath(categoryPath(slug), page));
  return { title, description: category.description, alternates: { canonical },
    openGraph: { title: `${title} | ${site.name}`, description: category.description, url: canonical, type: "website" } };
}

export function CategoryArchivePage({ slug, page = 1 }: { slug: string; page?: number }) {
  const { category, posts, pagination } = getCategoryArchive(slug, page);
  const breadcrumbs = getCategoryBreadcrumbItems(category.name, slug, page, category.ancestors);
  return <>
    <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
    <JsonLd data={buildCategoryCollectionJsonLd(category, posts, siteHelpers, page)} />
    <CategoryArchive categoryName={category.name} categorySlug={slug} posts={posts} description={category.intro} pagination={pagination} ancestors={category.ancestors} />
  </>;
}

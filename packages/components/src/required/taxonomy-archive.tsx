"use client";

import { getCategoryBreadcrumbItems, type PostMeta, type ArchivePagination, type CategoryProfile } from "@openblog/core";

import { useSiteHelpers } from "../provider";
import { obMuted, obText } from "../tokens";
import { Breadcrumbs } from "./breadcrumbs";
import { BlogShell } from "./blog-shell";
import { PostCard } from "./post-card";
import { Pagination } from "./pagination";

export function TaxonomyArchive({
  name,
  slug,
  posts,
  description,
  pagination,
  ancestors,
}: {
  name: string;
  slug: string;
  posts: PostMeta[];
  description: string;
  pagination?: ArchivePagination;
  ancestors?: CategoryProfile[];
}) {
  const site = useSiteHelpers();

  return (
    <BlogShell className="py-10 lg:py-14">
      <Breadcrumbs items={getCategoryBreadcrumbItems(name, slug, site, pagination?.page ?? 1, ancestors).map((item) => ({ name: item.name, href: item.path }))} />
      <header className="mt-6 max-w-3xl">
        <h1 className={`text-4xl font-semibold tracking-tight ${obText}`}>
          {name}
        </h1>
        <p className={`mt-3 text-lg ${obMuted}`}>
          {description}
        </p>
      </header>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
      {pagination ? <Pagination pagination={pagination} basePath={site.categoryPath(slug)} /> : null}
    </BlogShell>
  );
}

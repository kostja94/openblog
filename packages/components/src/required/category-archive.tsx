"use client";

import type { PostMeta, ArchivePagination, CategoryProfile } from "@openblog/core";

import { TaxonomyArchive } from "./taxonomy-archive";

export function CategoryArchive({
  categoryName,
  categorySlug,
  posts,
  description,
  pagination,
  ancestors,
}: {
  categoryName: string;
  categorySlug: string;
  posts: PostMeta[];
  description: string;
  pagination?: ArchivePagination;
  ancestors?: CategoryProfile[];
}) {
  return (
    <TaxonomyArchive
      name={categoryName}
      slug={categorySlug}
      posts={posts}
      description={description}
      pagination={pagination}
      ancestors={ancestors}
    />
  );
}

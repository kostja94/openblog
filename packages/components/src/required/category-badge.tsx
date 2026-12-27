"use client";

import { BlogLink as Link } from "../blog-link";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { obBorder, obHoverBorder, obHoverText, obText } from "../tokens";

export function CategoryBadge({ category, slug }: { category: string; slug: string }) {
  const { features } = useOpenBlog();
  const site = useSiteHelpers();

  if (!features.categories) {
    return null;
  }

  return (
    <Link
      href={site.categoryPath(slug)}
      className={`inline-flex rounded-full border px-3 py-1 text-sm font-medium ${obBorder} ${obText} ${obHoverBorder} ${obHoverText}`}
    >
      {category}
    </Link>
  );
}

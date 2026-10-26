import { notFound } from "next/navigation";
import { getArchivePagination, parseArchivePage } from "@openblog/core";
import { CategoryArchivePage, categoryArchiveMetadata } from "@/lib/archive-pages";
import { getPostsByCategory, getPublishedCategories } from "@/lib/posts";

type PageProps = { params: Promise<{ slug: string; page: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return getPublishedCategories().flatMap(({ slug }) => {
    const { pageCount } = getArchivePagination(getPostsByCategory(slug).length);
    return Array.from({ length: pageCount - 1 }, (_, index) => ({ slug, page: String(index + 2) }));
  });
}
async function pageParams(params: PageProps["params"]) {
  const { slug, page: value } = await params;
  const page = parseArchivePage(value);
  if (!page) notFound();
  return { slug, page };
}
export async function generateMetadata({ params }: PageProps) { const { slug, page } = await pageParams(params); return categoryArchiveMetadata(slug, page); }
export default async function Page({ params }: PageProps) { return <CategoryArchivePage {...await pageParams(params)} />; }

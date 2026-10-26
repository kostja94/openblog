import { notFound } from "next/navigation";
import { getArchivePagination, parseArchivePage } from "@openblog/core";
import { BlogArchivePage, blogArchiveMetadata } from "@/lib/archive-pages";
import { getAllPosts } from "@/lib/posts";

type PageProps = { params: Promise<{ page: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  const { pageCount } = getArchivePagination(getAllPosts().length);
  return Array.from({ length: pageCount - 1 }, (_, index) => ({ page: String(index + 2) }));
}
async function pageNumber(params: PageProps["params"]) {
  const page = parseArchivePage((await params).page);
  if (!page) notFound();
  return page;
}
export async function generateMetadata({ params }: PageProps) { return blogArchiveMetadata(await pageNumber(params)); }
export default async function Page({ params }: PageProps) { return <BlogArchivePage page={await pageNumber(params)} />; }

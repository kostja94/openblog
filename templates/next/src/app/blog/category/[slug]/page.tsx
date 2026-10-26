import { CategoryArchivePage, categoryArchiveMetadata } from "@/lib/archive-pages";
import { getPublishedCategories } from "@/lib/posts";

type PageProps = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return getPublishedCategories().map((category) => ({ slug: category.slug })); }
export async function generateMetadata({ params }: PageProps) { return categoryArchiveMetadata((await params).slug); }
export default async function CategoryPage({ params }: PageProps) { return <CategoryArchivePage slug={(await params).slug} />; }

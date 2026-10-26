import { BlogArchivePage, blogArchiveMetadata } from "@/lib/archive-pages";

export const metadata = blogArchiveMetadata();
export default function BlogIndexPage() { return <BlogArchivePage />; }

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthorBox, BlogShell, Breadcrumbs, JsonLd, PostCard } from "@openblog/components";
import { buildAuthorProfileJsonLd, resolveFeatures } from "@openblog/core";
import { absoluteUrl, authorPath } from "@/config/site";
import { buildBreadcrumbJsonLd } from "@/lib/schema";
import { getPublishedAuthors, getPostsByAuthor } from "@/lib/posts";
import { config, siteHelpers } from "@/lib/openblog-config";

const features = resolveFeatures(config);
type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return features.authors ? getPublishedAuthors().map(({ slug }) => ({ slug })) : [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  if (!features.authors) return {};
  const { slug } = await params;
  const author = getPublishedAuthors().find((profile) => profile.slug === slug);
  if (!author) return {};
  const canonical = absoluteUrl(authorPath(slug));
  return {
    title: author.name,
    description: author.bio ?? `Published articles by ${author.name} on ${config.site.name}.`,
    alternates: { canonical },
    openGraph: { title: author.name, url: canonical, type: author.type === "Person" ? "profile" : "website" },
  };
}

export default async function AuthorPage({ params }: PageProps) {
  if (!features.authors) notFound();
  const { slug } = await params;
  const author = getPublishedAuthors().find((profile) => profile.slug === slug);
  if (!author) notFound();
  const posts = getPostsByAuthor(slug);
  const breadcrumbs = [
    { name: "Home", path: siteHelpers.runtime.homeUrl },
    { name: "Blog", path: siteHelpers.blogPath() },
    { name: author.name, path: siteHelpers.authorPath(slug) },
  ];
  return <>
    <JsonLd data={[buildAuthorProfileJsonLd(author, siteHelpers), buildBreadcrumbJsonLd(breadcrumbs)]} />
    <BlogShell className="py-10 lg:py-14">
      <Breadcrumbs items={breadcrumbs.map(({ name, path }) => ({ name, href: path }))} />
      <AuthorBox author={author} variant="profile" />
      <section aria-labelledby="author-articles" className="mt-12">
        <h2 id="author-articles" className="text-2xl font-semibold tracking-tight">Articles by {author.name}</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">{posts.map((post) => <PostCard key={post.slug} post={post} />)}</div>
      </section>
    </BlogShell>
  </>;
}

import { toMeta } from "@openblog/content";
import { notFound } from "next/navigation";
import { BlogShell, JsonLd, PostCard, BlogLink } from "@openblog/components";
import { collections } from "@openblog/core";
import { getAllPosts } from "@/lib/posts";
import { config, siteHelpers as site } from "@/lib/openblog-config";

type Props = { params: Promise<{ kind: string; id: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return collections(getAllPosts()).map(({ kind, id }) => ({ kind, id }));
}
async function read({ params }: Props) {
  const { kind, id } = await params;
  const group = collections(getAllPosts()).find(g => g.kind === kind && g.id === id);
  if (!group) notFound();
  const title = kind === "kind" ? config.contentTypes?.[id]?.label ?? id : id.replaceAll("-", " ");
  return { group, title, url: site.absoluteUrl(site.blogPath(group.path)) };
}
export async function generateMetadata(props: Props) {
  const { title, url } = await read(props);
  return { title, alternates: { canonical: url } };
}
export default async function Collection(props: Props) {
  const { group, title, url } = await read(props);
  return <BlogShell className="py-12">
    <BlogLink href={site.blogPath()} className="text-sm hover:underline">Blog</BlogLink>
    <p className="mt-8 text-xs uppercase tracking-widest">{group.kind} · {group.posts.length}</p>
    <h1 className="mt-2 text-4xl font-semibold capitalize">{title}</h1>
    <ol className="mt-10 grid gap-8 md:grid-cols-2">{group.posts.map(post =>
      <li key={post.slug}><PostCard post={toMeta(post)} /></li>)}</ol>
    <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: title, url,
      mainEntity: { "@type": "ItemList", itemListElement: group.posts.map((post, i) => ({
        "@type": "ListItem", position: i + 1, url: site.absoluteUrl(site.postPath(post.slug)), name: post.title,
      })) } }} />
  </BlogShell>;
}

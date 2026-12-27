import { normalizeTag, type Post, type PostMeta } from "./types/post";
import type { OpenBlogConfig } from "./config/types";

export type CollectionKind = "topic" | "series" | "kind";
export function collectionPath(kind: CollectionKind, id: string) {
  return ["collections", kind, id].join("/");
}

export function collections<T extends PostMeta>(posts: T[]) {
  const groups = new Map<string, { kind: CollectionKind; id: string; path: string; posts: T[] }>();
  function add(kind: CollectionKind, id: string, post: T) {
    const path = collectionPath(kind, id);
    if (!groups.has(path)) groups.set(path, { kind, id, path, posts: [] });
    groups.get(path)!.posts.push(post);
  }
  for (const post of posts) {
    if (post.draft) continue;
    for (const topic of post.topics ?? []) add("topic", topic, post);
    if (post.series) add("series", post.series.id, post);
    if (post.kind) add("kind", post.kind, post);
  }
  for (const group of groups.values()) {
    if (group.kind === "series") group.posts.sort((a, b) => a.series!.order - b.series!.order);
  }
  return [...groups.values()];
}

export function checkEditorial(posts: PostMeta[], config: OpenBlogConfig) {
  const errors: string[] = [];
  const live = posts.filter(p => !p.draft);
  const published = new Set(live.map(p => p.slug));
  const orders = new Set<string>();
  for (const post of posts) {
    const type = post.kind && Object.hasOwn(config.contentTypes ?? {}, post.kind) ? config.contentTypes![post.kind] : undefined;
    if (post.kind && !type) errors.push(post.slug + ": unknown kind " + post.kind);
    for (const key of Object.keys(type?.fields ?? {}))
      if (!Object.hasOwn(post.fields ?? {}, key)) errors.push(post.slug + ": missing field " + key);
    for (const key of Object.keys(post.fields ?? {}))
      if (!Object.hasOwn(type?.fields ?? {}, key)) errors.push(post.slug + ": unexpected field " + key);
    if (post.draft) continue;
    for (const slug of post.related ?? []) if (slug === post.slug || !published.has(slug))
      errors.push(post.slug + ": invalid related article " + slug);
    if (post.series) {
      const position = post.series.id + "/" + post.series.order;
      if (orders.has(position)) errors.push("Duplicate series position " + position);
      orders.add(position);
    }
  }
  if (live.filter(p => p.featured).length > 1) errors.push("Select at most one featured article per edition");
  return errors;
}

export function searchDocuments(posts: Post[]) {
  return posts.filter(p => !p.draft).map(p => ({
    slug: p.slug, title: p.title, excerpt: p.excerpt,
    text: normalizeTag([p.dek, p.description, ...p.tags, ...(p.topics ?? []), p.series?.id, p.kind,
      ...p.categories.map(c => c.name), ...p.authors.map(a => a.name), ...Object.values(p.fields ?? {}),
      p.content.replace(/<!--[\s\S]*?-->/g, "")].join(" ").replace(/\s+/g, " ")),
  }));
}
export type SearchDocument = ReturnType<typeof searchDocuments>[number];

export function search(index: SearchDocument[], query: string) {
  const terms = [...new Set(normalizeTag(query).split(/\s+/).filter(Boolean))];
  if (!terms.length) return [];
  return index.map(doc => {
    const title = normalizeTag(doc.title);
    const excerpt = normalizeTag(doc.excerpt);
    const scores = terms.map(term => title.includes(term) ? 8 : excerpt.includes(term) ? 3 : doc.text.includes(term) ? 1 : 0);
    return { doc, score: scores.includes(0) ? 0 : scores.reduce((sum: number, n) => sum + n, 0) };
  }).filter(row => row.score).sort((a, b) => b.score - a.score).map(row => row.doc);
}

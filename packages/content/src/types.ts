import type { AdjacentPosts, BlogIndexData, Post, PostMeta } from "@openblog/core";
import { normalizeTag, paginatePosts, getPostCategories } from "@openblog/core";

export interface ContentAdapter {
  listPosts(includeDrafts?: boolean): Post[];
  getPost(slug: string, includeDrafts?: boolean): Post | undefined;
}

export function toMeta(post: Post): PostMeta {
  const { content: _content, ...meta } = post;
  return meta;
}

export function getBlogIndexData(adapter: ContentAdapter, page = 1): BlogIndexData {
  const posts = adapter.listPosts().map(toMeta);
  posts.sort((a, b) => (a.pin ?? Infinity) - (b.pin ?? Infinity));
  const featured = page === 1 ? posts.find(p => p.featured) ?? posts[0] ?? null : null;
  const { posts: latest, pagination } = paginatePosts(posts, page);
  const byCategory: Record<string, PostMeta[]> = Object.create(null);
  const categoryNames = new Map<string, string>();

  for (const post of posts) {
    for (const category of getPostCategories(post, true)) {
      categoryNames.set(category.slug, category.name);
      if (!byCategory[category.slug]) byCategory[category.slug] = [];
      byCategory[category.slug]!.push(post);
    }
  }

  const categories = Object.entries(byCategory)
    .map(([slug, items]) => ({
      slug,
      name: categoryNames.get(slug)!,
      count: items.length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    featured,
    latest,
    // Serialize a normal object across React's server/client boundary.
    byCategory: { ...byCategory },
    categories,
    articleCount: posts.length,
    pagination,
  };
}

export function getPostsByCategory(
  adapter: ContentAdapter,
  categorySlug: string,
): PostMeta[] {
  return adapter
    .listPosts()
    .map(toMeta)
    .filter((post) => getPostCategories(post, true).some((category) => category.slug === categorySlug));
}

export function getPostsByTag(
  adapter: ContentAdapter,
  tagSlug: string,
): PostMeta[] {
  return adapter
    .listPosts()
    .map(toMeta)
    .filter((post) => post.tags.some((tag) => normalizeTag(tag) === normalizeTag(tagSlug)));
}

export function getPostsByAuthor(
  adapter: ContentAdapter,
  authorSlug: string,
): PostMeta[] {
  return adapter
    .listPosts()
    .map(toMeta)
    .filter((post) => post.authors.some((author) => author.slug === authorSlug));
}

export function getRelatedPosts(
  adapter: ContentAdapter,
  post: PostMeta,
  limit = 3,
): PostMeta[] {
  const postTagSlugs = new Set(post.tags.map(normalizeTag));

  return adapter
    .listPosts()
    .map(toMeta)
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      const manual = post.related?.indexOf(candidate.slug) ?? -1;
      const shared = post.topics?.filter(id => candidate.topics?.includes(id)).length ?? 0;
      let score = (post.series && post.series.id === candidate.series?.id ? 30 : 0) + shared * 15;
      if (
        getPostCategories(post, true).some((category) => getPostCategories(candidate, true).some((item) => item.id === category.id))
      ) {
        score += 10;
      }
      for (const tag of candidate.tags) {
        if (postTagSlugs.has(normalizeTag(tag))) {
          score += 1;
        }
      }
      return { candidate, score: manual >= 0 ? Infinity : score, manual };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => {
      if (a.manual >= 0 && b.manual >= 0) return a.manual - b.manual;
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.candidate.date.localeCompare(a.candidate.date);
    })
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}

/** Chronological neighbors in publish order (prev = older, next = newer) */
export function getAdjacentPosts(
  adapter: ContentAdapter,
  slug: string,
): AdjacentPosts {
  const posts = adapter.listPosts().map(toMeta);
  const index = posts.findIndex((post) => post.slug === slug);

  if (index === -1) {
    return { prev: null, next: null };
  }

  return {
    prev: posts[index + 1] ?? null,
    next: posts[index - 1] ?? null,
  };
}

export interface ContentService {
  adapter: ContentAdapter;
  listPosts: ContentAdapter["listPosts"];
  getPost: ContentAdapter["getPost"];
  getBlogIndexData: (page?: number) => BlogIndexData;
  getPostsByCategory: (categorySlug: string) => PostMeta[];
  getPostsByTag: (tagSlug: string) => PostMeta[];
  getPostsByAuthor: (authorSlug: string) => PostMeta[];
  getRelatedPosts: (post: PostMeta, limit?: number) => PostMeta[];
  getAdjacentPosts: (slug: string) => AdjacentPosts;
}

export function createContentService(adapter: ContentAdapter): ContentService {
  return {
    adapter,
    listPosts: (includeDrafts) => adapter.listPosts(includeDrafts),
    getPost: (slug, includeDrafts) => adapter.getPost(slug, includeDrafts),
    getBlogIndexData: (page) => getBlogIndexData(adapter, page),
    getPostsByCategory: (categorySlug) => getPostsByCategory(adapter, categorySlug),
    getPostsByTag: (tagSlug) => getPostsByTag(adapter, tagSlug),
    getPostsByAuthor: (authorSlug) => getPostsByAuthor(adapter, authorSlug),
    getRelatedPosts: (post, limit) => getRelatedPosts(adapter, post, limit),
    getAdjacentPosts: (slug) => getAdjacentPosts(adapter, slug),
  };
}

import { collections, collectionPath } from "../collections";
import type { BlogIndexData, Post, PostMeta } from "../types/post";
import type { AuthorProfile } from "../types/author";
import type { CategoryProfile, ResolvedCategory } from "../types/category";
import { resolvePostImageUrl } from "../utils/index";
import type { SiteHelpers } from "../site/context";
import { extractArticleFaq } from "../utils/article";
import { archivePagePath, getArchivePagination } from "../utils/pagination";
import { getPostCategories } from "../utils/categories";
import { ARTICLE_TYPE_LABELS } from "../types/post";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function buildFaqJsonLd(post: Post, site: SiteHelpers) {
  const faq = extractArticleFaq(post.content);
  if (post.draft || faq.errors.length || !faq.items.length) return undefined;
  const url = site.absoluteUrl(site.postPath(post.slug));
  return {
    "@context": "https://schema.org", "@type": "FAQPage", "@id": `${url}#article-faq`, url,
    inLanguage: site.runtime.site.locale,
    mainEntity: faq.items.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/** Local artwork gets a verified-format PNG derivative; remote assets stay unverified. */
export function getPostSocialImage(post: PostMeta, site: SiteHelpers) {
  if (!post.coverImage) return undefined;
  if (post.coverImage.startsWith("/")) return {
    url: site.absoluteUrl(`${site.postPath(post.slug)}/og.png`),
    width: 1200, height: 630, type: "image/png", alt: post.title,
  };
  return { url: resolvePostImageUrl(post.coverImage, site.absoluteUrl)!, alt: post.title };
}

export function buildAuthorJsonLd(author: AuthorProfile, site: SiteHelpers) {
  const url = site.absoluteUrl(site.authorPath(author.slug));
  const sameAs = [...new Set([...(author.sameAs ?? []), ...(author.linkedin ? [author.linkedin] : [])])];
  return {
    "@type": author.type, "@id": `${url}#identity`, identifier: author.id, name: author.name, url,
    ...(author.bio ? { description: author.bio } : {}),
    ...(author.avatar ? { image: resolvePostImageUrl(author.avatar, site.absoluteUrl) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function buildAuthorProfileJsonLd(author: AuthorProfile, site: SiteHelpers) {
  return { "@context": "https://schema.org", "@type": "ProfilePage", url: site.absoluteUrl(site.authorPath(author.slug)), mainEntity: buildAuthorJsonLd(author, site) };
}

export function buildBlogPostingJsonLd(post: Post | PostMeta, site: SiteHelpers) {
  const features = site.runtime.features;
  const url = site.absoluteUrl(site.postPath(post.slug));
  const imageUrl = getPostSocialImage(post, site)?.url;

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    ...(post.updated ? { dateModified: post.updated } : {}),
    ...(features.authors && post.authors.length
      ? {
          author: post.authors.map((author) => buildAuthorJsonLd(author, site)),
        }
      : {}),
    publisher: {
      "@type": "Organization",
      name: site.runtime.site.name,
      url: site.absoluteUrl("/"),
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    inLanguage: site.runtime.site.locale,
    ...(features.tags && post.tags.length ? { keywords: post.tags } : {}),
    ...(features.categories && post.categories.length
      ? { articleSection: post.categories.map((category) => category.name) }
      : {}),
    ...(post.series ? { isPartOf: { "@type": "CreativeWorkSeries", name: post.series.id,
      url: site.absoluteUrl(site.blogPath(collectionPath("series", post.series.id))) }, position: post.series.order } : {}),
    ...(post.topics ? { about: post.topics.map(id => ({ "@type": "Thing", name: id,
      url: site.absoluteUrl(site.blogPath(collectionPath("topic", id))) })) } : {}),
    ...(post.video ? { video: { "@type": "VideoObject", name: post.video.title, description: post.description,
      uploadDate: post.date, contentUrl: resolvePostImageUrl(post.video.src, site.absoluteUrl),
      thumbnailUrl: resolvePostImageUrl(post.video.poster ?? post.coverImage, site.absoluteUrl) } } : {}),
    ...(post.articleType ? { genre: ARTICLE_TYPE_LABELS[post.articleType] } : {}),
    url,
    ...(imageUrl ? { image: [imageUrl] } : {}),
  };
}

export function buildCategoryCollectionJsonLd(category: ResolvedCategory, posts: PostMeta[], site: SiteHelpers, page = 1) {
  const url = site.absoluteUrl(archivePagePath(site.categoryPath(category.slug), page));
  return {
    "@context": "https://schema.org", "@type": "CollectionPage", "@id": url,
    url, name: category.name, description: category.description,
    ...(category.ancestors?.length ? { isPartOf: { "@type": "CollectionPage", "@id": site.absoluteUrl(site.categoryPath(category.ancestors[category.ancestors.length - 1]!.slug)) } } : {}),
    mainEntity: articleListSchema(posts, site),
  };
}

function articleListSchema(posts: PostMeta[], site: SiteHelpers) {
  const visible = [...new Map(posts.filter((post) => !post.draft).map((post) => [post.slug, post])).values()];
  return { "@type": "ItemList", itemListElement: visible.map((post, index) => {
    const url = site.absoluteUrl(site.postPath(post.slug));
    return { "@type": "ListItem", position: index + 1, item: { "@type": "BlogPosting", "@id": `${url}#article`, name: post.title, url } };
  }) };
}

export function buildBlogIndexJsonLd(data: BlogIndexData, site: SiteHelpers) {
  const url = site.absoluteUrl(archivePagePath(site.blogPath(), data.pagination?.page ?? 1));
  return {
    "@context": "https://schema.org", "@type": "CollectionPage", "@id": url, url,
    name: `Blog | ${site.runtime.site.name}`, description: site.runtime.site.description,
    mainEntity: articleListSchema([...(data.featured ? [data.featured] : []), ...data.latest], site),
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[],
  site: SiteHelpers,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path.startsWith("http")
        ? item.path
        : site.absoluteUrl(item.path),
    })),
  };
}

export function getArticleBreadcrumbItems(
  postTitle: string,
  slug: string,
  _categoryName: string | undefined,
  _categorySlug: string | undefined,
  site: SiteHelpers,
) {
  const items: { name: string; path: string }[] = [
    { name: "Home", path: site.runtime.homeUrl },
    { name: "Blog", path: site.blogPath() },
  ];

  items.push({ name: postTitle, path: site.postPath(slug) });

  return items;
}

export function getCategoryBreadcrumbItems(
  categoryName: string,
  categorySlug: string,
  site: SiteHelpers,
  page = 1,
  ancestors: CategoryProfile[] = [],
) {
  return [
    { name: "Home", path: site.runtime.homeUrl },
    { name: "Blog", path: site.blogPath() },
    ...ancestors.map((category) => ({ name: category.name, path: site.categoryPath(category.slug) })),
    { name: categoryName, path: site.categoryPath(categorySlug) },
    ...(page > 1 ? [{ name: `Page ${page}`, path: archivePagePath(site.categoryPath(categorySlug), page) }] : []),
  ];
}

export function buildRssFeed(
  posts: PostMeta[],
  site: SiteHelpers,
): string {
  const features = site.runtime.features;

  const items = posts
    .filter((post) => !post.draft)
    .map((post) => {
      const url = site.absoluteUrl(site.postPath(post.slug));
      const categoryXml =
        features.categories && post.categories.length
          ? post.categories.map((category) => `\n      <category>${escapeXml(category.name)}</category>`).join("")
          : "";
      const authorXml =
        features.authors && post.authors.length
          ? post.authors.map((author) => `\n      <dc:creator>${escapeXml(author.name)}</dc:creator>`).join("")
          : "";
      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>${categoryXml}${authorXml}
    </item>`;
    })
    .join("");

  const language = site.runtime.site.locale.toLowerCase();

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(site.runtime.site.name)}</title>
    <link>${escapeXml(site.absoluteUrl(site.blogPath()))}</link>
    <description>${escapeXml(site.runtime.site.description)}</description>
    <language>${escapeXml(language)}</language>${items}
  </channel>
</rss>`;
}

function formatSitemapLastmod(date: string): string {
  return new Date(date).toISOString().split("T")[0]!;
}

function latestDateFromPosts(items: PostMeta[]): string | undefined {
  let latest: string | undefined;
  for (const post of items) {
    const candidate = post.updated ?? post.date;
    if (candidate && (!latest || candidate > latest)) {
      latest = candidate;
    }
  }
  return latest;
}

function buildSitemapUrlEntry(loc: string, lastmod?: string): string {
  const lastmodLine = lastmod
    ? `\n  <lastmod>${formatSitemapLastmod(lastmod)}</lastmod>`
    : "";
  return `<url>
  <loc>${escapeXml(loc)}</loc>${lastmodLine}
  <changefreq>weekly</changefreq>
</url>`;
}

export function buildSitemapXml(posts: PostMeta[], site: SiteHelpers): string {
  posts = posts.filter((post) => !post.draft);
  const features = site.runtime.features;
  const entries: { loc: string; lastmod?: string }[] = [];

  for (const group of collections(posts)) entries.push({
    loc: site.absoluteUrl(site.blogPath(group.path)), lastmod: latestDateFromPosts(group.posts),
  });
  const blogLastmod = latestDateFromPosts(posts);
  entries.push({
    loc: site.absoluteUrl(site.blogPath()),
    ...(blogLastmod ? { lastmod: blogLastmod } : {}),
  });
  for (let page = 2; page <= getArchivePagination(posts.length).pageCount; page++) {
    entries.push({ loc: site.absoluteUrl(archivePagePath(site.blogPath(), page)), ...(blogLastmod ? { lastmod: blogLastmod } : {}) });
  }

  for (const post of posts) {
    entries.push({
      loc: site.absoluteUrl(site.postPath(post.slug)),
      ...(post.date ? { lastmod: post.updated ?? post.date } : {}),
    });
  }

  if (features.categories) {
    const categorySlugs = [
      ...new Set(
        posts
          .flatMap((post) => getPostCategories(post, true).map((category) => category.slug))
          .filter((slug): slug is string => Boolean(slug)),
      ),
    ];
    for (const slug of categorySlugs) {
      const categoryPosts = posts.filter((post) => getPostCategories(post, true).some((category) => category.slug === slug));
      const lastmod = latestDateFromPosts(categoryPosts);
      entries.push({
        loc: site.absoluteUrl(site.categoryPath(slug)),
        ...(lastmod ? { lastmod } : {}),
      });
      for (let page = 2; page <= getArchivePagination(categoryPosts.length).pageCount; page++) {
        entries.push({ loc: site.absoluteUrl(archivePagePath(site.categoryPath(slug), page)), ...(lastmod ? { lastmod } : {}) });
      }
    }
  }

  if (features.authors) {
    const authorSlugs = new Set(
      posts.flatMap((post) => post.authors.map((author) => author.slug)),
    );
    for (const slug of authorSlugs) {
      const authorPosts = posts.filter(
        (post) => post.authors.some((author) => author.slug === slug),
      );
      const lastmod = latestDateFromPosts(authorPosts);
      entries.push({
        loc: site.absoluteUrl(site.authorPath(slug)),
        ...(lastmod ? { lastmod } : {}),
      });
    }
  }

  const body = entries
    .map(({ loc, lastmod }) => buildSitemapUrlEntry(loc, lastmod))
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;
}

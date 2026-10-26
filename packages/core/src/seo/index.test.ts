import { describe, expect, it } from "vitest";

import type { ResolvedFeatures } from "../config/types";
import type { PostMeta } from "../types/post";
import type { SiteHelpers } from "../site/context";
import { buildBlogIndexJsonLd, buildFaqJsonLd, getPostSocialImage, buildAuthorProfileJsonLd, buildCategoryCollectionJsonLd, buildBlogPostingJsonLd, buildRssFeed, buildSitemapXml, getArticleBreadcrumbItems, getCategoryBreadcrumbItems } from "./index";

function createMockSite(
  features: Partial<ResolvedFeatures> = {},
  baseUrl = "https://example.com",
): SiteHelpers {
  const runtime = {
    site: {
      name: "Test Blog",
      description: "Test description for the blog sitemap tests.",
      locale: "en-US",
    },
    deployMode: "standalone" as const,
    siteUrl: baseUrl,
    homeUrl: baseUrl,
    blogBasePath: "/blog",
    features: {
      categories: true,
      tags: true,
      authors: true,
      rss: true,
      ...features,
    },
  };

  return {
    runtime,
    blogPath: (...segments: string[]) => {
      const parts = ["/blog", ...segments].filter(Boolean);
      return parts.join("/").replace(/\/+/g, "/") || "/";
    },
    postPath: (slug: string) => `/blog/${slug}`,
    categoryPath: (slug: string) => `/blog/category/${slug}`,
    authorPath: (slug: string) => `/blog/author/${slug}`,
    absoluteUrl: (path: string) => {
      if (path === "/" || path === "") {
        return baseUrl;
      }
      const normalized = path.startsWith("/") ? path : `/${path}`;
      return `${baseUrl}${normalized}`;
    },
    blogIndexUrl: () => `${baseUrl}/blog`,
    isSubdomainMode: () => false,
    isStandaloneMode: () => true,
    isSubdirectoryMode: () => false,
  };
}

function categoryFixture(name: string, slug: string) { return { id: slug, slug, name, intro: "Introduction", description: "Search copy" }; }

function createPost(overrides: Partial<PostMeta> = {}): PostMeta {
  return {
    slug: "hello-world",
    title: "Hello World",
    description:
      "A sample post description that is long enough to satisfy frontmatter validation requirements for SEO.",
    dek: "Reader introduction.",
    excerpt: "Collection summary.",
    date: "2024-01-15",
    authors: [{ id: "test-author", slug: "test-profile", name: "Test Author", type: "Person" }],
    categories: [categoryFixture("Guides", "guides")],
    tags: [],
    draft: false,
    readingMinutes: 3,
    ...overrides,
  };
}

describe("reader copy consumers", () => {
  it("shares direct categories across Schema and RSS while keeping article type separate", () => {
    const parent = categoryFixture("Knowledge", "knowledge");
    const child = { ...categoryFixture("Guides", "guides"), parent: parent.id, ancestors: [parent] };
    const post = createPost({ categories: [child, categoryFixture("Research", "research")], articleType: "tutorial" });
    const site = createMockSite();
    expect(buildBlogPostingJsonLd(post, site)).toMatchObject({ articleSection: ["Guides", "Research"], genre: "Tutorial" });
    expect(buildRssFeed([post], site)).toContain("<category>Research</category>");
    expect(buildSitemapXml([post], site)).toContain("/category/knowledge");
    expect(buildCategoryCollectionJsonLd(child, [post], site).isPartOf?.["@id"]).toBe("https://example.com/blog/category/knowledge");
    expect(getCategoryBreadcrumbItems(child.name, child.slug, site, 2, [parent]).map((item) => item.name)).toEqual(["Home", "Blog", "Knowledge", "Guides", "Page 2"]);
  });
  it("includes archive pages in the sitemap and gives each page its own schema identity", () => {
    const site = createMockSite();
    const posts = Array.from({ length: 13 }, (_, index) => createPost({ slug: `post-${index}` }));
    const sitemap = buildSitemapXml(posts, site);
    expect(sitemap).toContain("https://example.com/blog/page/2");
    expect(sitemap).toContain("https://example.com/blog/category/guides/page/2");
    const schema = buildBlogIndexJsonLd({ featured: null, latest: posts.slice(12), byCategory: {}, categories: [], articleCount: 13, pagination: { page: 2, pageCount: 2, pageSize: 12, total: 13 } }, site);
    expect(schema.url).toBe("https://example.com/blog/page/2");
    expect(schema.mainEntity.itemListElement).toHaveLength(1);
  });
  it("limits index Schema to visible unique articles and reuses article identities", () => {
    const post = createPost();
    const site = createMockSite();
    const schema = buildBlogIndexJsonLd({ featured: post, latest: [post], byCategory: {}, categories: [], articleCount: 9 }, site);
    expect(schema.mainEntity.itemListElement).toHaveLength(1);
    expect(schema.mainEntity.itemListElement[0]?.item["@id"]).toBe(buildBlogPostingJsonLd(post, site)["@id"]);
    expect(schema.description).toBe(site.runtime.site.description);
  });
  it("derives FAQ Schema only from the visible authored Markdown region", () => {
    const post = { ...createPost(), content: "## FAQ\n\n### Where is the source?\n\nIn **Markdown**, with a [link](/guide)." };
    const schema = buildFaqJsonLd(post, createMockSite());
    expect(schema).toMatchObject({ "@type": "FAQPage", "@id": "https://example.com/blog/hello-world#article-faq", mainEntity: [
      { "@type": "Question", name: "Where is the source?", acceptedAnswer: { "@type": "Answer", text: "In Markdown, with a link." } },
    ] });
    expect(buildFaqJsonLd({ ...post, draft: true }, createMockSite())).toBeUndefined();
    expect(buildFaqJsonLd({ ...post, content: "## FAQ\n\n### Unanswered?" }, createMockSite())).toBeUndefined();
    expect(buildFaqJsonLd({ ...post, content: "No invented FAQ." }, createMockSite())).toBeUndefined();
  });
  it("uses a PNG derivative for local covers, with shared Schema URL and no fabricated remote dimensions", () => {
    const site = createMockSite();
    const post = createPost({ coverImage: "/cover.svg" });
    const image = getPostSocialImage(post, site);
    expect(image).toMatchObject({ url: "https://example.com/blog/hello-world/og.png", width: 1200, height: 630, type: "image/png" });
    expect(buildBlogPostingJsonLd(post, site).image).toEqual([image?.url]);
    expect(getPostSocialImage(createPost({ coverImage: "https://cdn.example.com/cover.jpg" }), site)).toEqual({ url: "https://cdn.example.com/cover.jpg", alt: "Hello World" });
    expect(getPostSocialImage(createPost(), site)).toBeUndefined();
    site.postPath = (slug) => `/${slug}`;
    expect(getPostSocialImage(post, site)?.url).toBe("https://example.com/hello-world/og.png");
  });
  it("shares truthful ordered Person/Organization identities across articles and profile pages", () => {
    const site = createMockSite();
    const post = createPost({ authors: [
      { id: "stable-person", slug: "public-profile", type: "Person", name: "Writer", bio: "Supplied bio.", linkedin: "https://www.linkedin.com/in/test-writer" },
      { id: "team", slug: "editorial", type: "Organization", name: "Editorial" },
    ] });
    const schema = buildBlogPostingJsonLd(post, site);
    expect(schema.author?.map((item) => item["@type"])).toEqual(["Person", "Organization"]);
    expect(schema.author?.[0]).toEqual(buildAuthorProfileJsonLd(post.authors[0]!, site).mainEntity);
    expect(schema.author?.[0]?.sameAs).toEqual(["https://www.linkedin.com/in/test-writer"]);
    expect(schema.author?.[0]?.["@id"]).toBe("https://example.com/blog/author/public-profile#identity");
    const rss = buildRssFeed([post], site);
    expect(rss).toContain("<dc:creator>Writer</dc:creator>");
    expect(rss.indexOf("<dc:creator>Writer")).toBeLessThan(rss.indexOf("<dc:creator>Editorial"));
    const sitemap = buildSitemapXml([post], site);
    expect(sitemap).toContain("/blog/author/public-profile");
    expect(sitemap).toContain("/blog/author/editorial");
    expect(buildBlogPostingJsonLd(post, createMockSite({ authors: false }))).not.toHaveProperty("author");
    expect(buildSitemapXml([post], createMockSite({ authors: false }))).not.toContain("/blog/author/");
  });
  it("uses Home → Blog → article independently of taxonomy, with the real Home destination", () => {
    const site = createMockSite();
    site.runtime.homeUrl = "https://product.example.com";
    expect(getArticleBreadcrumbItems("Hello", "hello", "Guides", "guides", site)).toEqual([
      { name: "Home", path: "https://product.example.com" },
      { name: "Blog", path: "/blog" },
      { name: "Hello", path: "/blog/hello" },
    ]);
    expect(getCategoryBreadcrumbItems("Guides", "guides", site)[0].path).toBe("https://product.example.com");
  });
  it("keeps structured-data description independent from reader copy", () => {
    const post = createPost({ dek: "Introduction.", excerpt: "Summary." });
    expect(buildBlogPostingJsonLd(post, createMockSite()).description).toBe(post.description);
  });

  it("uses and escapes the full excerpt in RSS", () => {
    const excerpt = "Research & development <notes> ".repeat(20).trim();
    const post = createPost({ dek: "Introduction.", excerpt });
    const xml = buildRssFeed([post], createMockSite());
    expect(xml).toContain(`<description>${excerpt.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</description>`);
    expect(xml).not.toContain(post.description);
    expect(xml).not.toContain("<description>Introduction.</description>");
  });


});

describe("buildSitemapXml", () => {
  it("defensively excludes draft articles and their author/category URLs from feeds and sitemap", () => {
    const draft = createPost({ slug: "private-draft", title: "Unpublished story", draft: true, categories: [categoryFixture("Private", "private-topic")], authors: [{ id: "private-writer", slug: "private-profile", name: "Private Writer", type: "Person" }] });
    const site = createMockSite();
    for (const output of [buildRssFeed([draft], site), buildSitemapXml([draft], site)]) {
      expect(output).not.toContain("private-");
      expect(output).not.toContain("Unpublished story");
    }
  });
  it("keeps tags as keywords without generating archive URLs or sitemap entries", () => {
    const post = createPost({ tags: ["tutorial", "研究"] });
    const site = createMockSite({ tags: true });
    expect(buildSitemapXml([post], site)).not.toContain("/tag/");
    expect(buildBlogPostingJsonLd(post, site).keywords).toEqual(post.tags);
    expect(buildBlogPostingJsonLd(post, createMockSite({ tags: false }))).not.toHaveProperty("keywords");
  });
  it("builds category collection Schema from the maintained record and visible articles", () => {
    const category = { id: "guides", slug: "learn", name: "学习指南", intro: "Reader introduction.", description: "Search copy." };
    const schema = buildCategoryCollectionJsonLd(category, [createPost()], createMockSite());
    expect(schema).toMatchObject({ "@type": "CollectionPage", url: "https://example.com/blog/category/learn", name: "学习指南", description: "Search copy." });
    expect(schema.mainEntity.itemListElement[0]).toMatchObject({ position: 1, item: { url: "https://example.com/blog/hello-world" } });
  });
  it("includes post URLs with lastmod from updated or date", () => {
    const site = createMockSite();
    const posts = [
      createPost({
        slug: "first-post",
        date: "2024-01-10",
        updated: "2024-02-01",
      }),
      createPost({
        slug: "second-post",
        date: "2024-03-20",
        categories: [categoryFixture("News", "news")],
      }),
    ];

    const xml = buildSitemapXml(posts, site);

    expect(xml).toContain("<loc>https://example.com/blog/first-post</loc>");
    expect(xml).toContain("<lastmod>2024-02-01</lastmod>");
    expect(xml).toContain("<loc>https://example.com/blog/second-post</loc>");
    expect(xml).toContain("<lastmod>2024-03-20</lastmod>");
  });

  it("includes category URLs when features.categories is enabled", () => {
    const site = createMockSite({ categories: true });
    const posts = [
      createPost({ categories: [categoryFixture("Guides", "guides")], }),
      createPost({
        slug: "release-notes",
        categories: [categoryFixture("News", "news")],
      }),
    ];

    const xml = buildSitemapXml(posts, site);

    expect(xml).toContain("<loc>https://example.com/blog/category/guides</loc>");
    expect(xml).toContain("<loc>https://example.com/blog/category/news</loc>");
  });

  it("excludes category URLs when features.categories is disabled", () => {
    const site = createMockSite({ categories: false });
    const posts = [
      createPost({ categories: [categoryFixture("Guides", "guides")], }),
      createPost({
        slug: "release-notes",
        categories: [categoryFixture("News", "news")],
      }),
    ];

    const xml = buildSitemapXml(posts, site);

    expect(xml).toContain("<loc>https://example.com/blog/hello-world</loc>");
    expect(xml).not.toContain("/blog/category/");
  });
});

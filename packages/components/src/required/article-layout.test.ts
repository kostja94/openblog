import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OpenBlogConfig, Post } from "@openblog/core";
import { OpenBlogProvider } from "../provider";
import { ArticleLayout } from "./article-layout";
import { FeaturedImage } from "./featured-image";
import { AuthorBox } from "../optional/author-box";
import { CategoryArchive } from "./category-archive";
import { TagsList } from "../optional/tags-list";
import { PostCard } from "./post-card";
import { FeaturedPost } from "./featured-post";
import { BlogShell } from "./blog-shell";

const config: OpenBlogConfig = {
  site: { name: "Blog", description: "Test blog", locale: "en-US", url: "https://example.com" },
  content: { adapter: "local-md", options: { dir: "content/blog" } },
  theme: "minimal",
  features: { authors: false, tags: false, categories: false },
};
const post: Post = {
  title: "Article", description: "SEO description", dek: "Reader introduction", excerpt: "Card summary",
  slug: "article", date: "2026-01-01", draft: false, tags: [], authors: [], categories: [], readingMinutes: 2,
  content: '## Body\n\n[guide]: /guide\n\n[FAQ](#faq)\n\n### Installation\n\nMain.\n\n## TL;DR\n\n- [Read][guide]\n\n## FAQ\n\n### Installation\n\n[Back](#body) and [guide][guide].',
};

function render(currentConfig = config) {
  return renderToStaticMarkup(createElement(OpenBlogProvider, { config: currentConfig,
    children: createElement(ArticleLayout, { post, pageUrl: "https://example.com/blog/article", latestPosts: [post, { ...post, slug: "newer", title: "Newer article" }] }),
  }));
}

describe("article composition", () => {
  it("contains long strings and allows multi-author card metadata to wrap", () => {
    const longText = "LongUnbrokenContent".repeat(30);
    const longPost = { ...post, title: longText, excerpt: longText, authors: [1, 2, 3].map((id) => ({ id: `writer-${id}`, slug: `writer-${id}`, type: "Person" as const, name: `${longText}${id}` })) };
    for (const Component of [PostCard, FeaturedPost]) {
      const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config: { ...config, features: { authors: true } },
        children: createElement(Component, { post: longPost }),
      }));
      expect(html).toContain("min-w-0");
      expect(html).toContain("[overflow-wrap:anywhere]");
      expect(html).toContain(longText);
      if (Component === PostCard) {
        expect(html).toMatch(/class="mt-4 flex flex-wrap items-center/);
        for (const id of [1, 2, 3]) expect(html).toContain(`href="/blog/author/writer-${id}"`);
      }
    }
    const shell = renderToStaticMarkup(createElement(BlogShell, { children: longText }));
    expect(shell).toContain("[overflow-wrap:anywhere]");
    expect(shell).toContain("min-w-0");
  });
  it("treats HTTP schemes case-insensitively without sending external covers to the local optimizer", () => {
    const html = renderToStaticMarkup(createElement(FeaturedImage, { src: "HTTPS://images.example.com/cover.png", alt: "Cover" }));
    expect(html).toContain('src="HTTPS://images.example.com/cover.png"');
    expect(html).not.toContain("/_next/image");
    expect(html).toContain('loading="lazy"');
  });
  it("renders every assigned category and an independent non-link article type", () => {
    const categories = ["Research", "Products"].map((name) => ({ id: name.toLowerCase(), slug: name.toLowerCase(), name, intro: "Intro", description: "Search" }));
    const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config: { ...config, features: { ...config.features, categories: true } },
      children: createElement(ArticleLayout, { post: { ...post, categories, articleType: "case-study" }, pageUrl: "https://example.com/blog/article" }),
    }));
    expect(html).toContain('href="/blog/category/research"');
    expect(html).toContain('href="/blog/category/products"');
    expect(html).toContain("Case study");
    expect(html).not.toContain("/type/");
  });
  it("renders the Markdown summary once, keeps it in the body when disabled, and never invents it", () => {
    const enabled = render();
    expect(enabled.match(/id="article-summary"/g)).toHaveLength(1);
    const disabled = render({ ...config, components: { optional: { tldr: false } } });
    expect(disabled).not.toContain('id="article-summary"');
    expect(disabled).toContain('id="content-tl-dr"');
    expect(disabled).toMatch(/<li>[\s\S]*?href="\/guide"/);
    const withoutSummary = renderToStaticMarkup(createElement(OpenBlogProvider, { config,
      children: createElement(ArticleLayout, { post: { ...post, content: "## Body\n\nArticle text." }, pageUrl: "https://example.com/blog/article" }),
    }));
    expect(withoutSummary).not.toContain('id="article-summary"');
  });
  it("shares the explicit cover across hero, cards and featured collections without cropping", () => {
    const withCover = { ...post, coverImage: "https://images.example.com/cover.png" };
    for (const Component of [PostCard, FeaturedPost]) {
      const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config,
        children: createElement(Component, { post: withCover }),
      }));
      expect(html).toContain('src="https://images.example.com/cover.png"');
      expect(html).toContain("aspect-[1200/630]");
      expect(html).toContain("object-contain");
      expect(html).not.toContain("object-cover");
    }
    const card = renderToStaticMarkup(createElement(OpenBlogProvider, { config,
      children: createElement(PostCard, { post: withCover }),
    }));
    expect(card).toContain('loading="lazy"');
    const hero = renderToStaticMarkup(createElement(FeaturedImage, { src: withCover.coverImage, alt: "Cover", priority: true }));
    expect(hero).toContain('loading="eager"');
    expect(hero).toContain('alt="Cover"');
  });
  it("uses maintained category URLs and shared breadcrumbs while tags remain non-link labels", () => {
    const currentConfig = { ...config, features: { categories: true, tags: true, authors: false } };
    const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config: currentConfig,
      children: createElement(CategoryArchive, { categoryName: "中文分类", categorySlug: "stable-route", description: "Reader-facing category introduction.", posts: [{ ...post, categories: [{id: "test", name: "中文分类", slug: "stable-route", intro: "Intro", description: "Search"}] }] }),
    }));
    expect(html).toContain('href="/blog/category/stable-route"');
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain("Home");
    expect(html).toContain("Reader-facing category introduction.");
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    const tags = renderToStaticMarkup(createElement(OpenBlogProvider, { config: currentConfig,
      children: createElement(TagsList, { tags: ["研究", "tutorial"] }),
    }));
    expect(tags).toContain("研究");
    expect(tags).not.toContain("<a");
  });
  it("shares ordered real-profile bylines and cards, including LinkedIn", () => {
    const authors: Post["authors"] = [
      { id: "writer", slug: "writer-profile", type: "Person", name: "Test Writer", bio: "Supplied author biography.", linkedin: "https://www.linkedin.com/in/test-writer" },
      { id: "team", slug: "editorial", type: "Organization", name: "Test Team", bio: "Supplied team biography." },
    ];
    const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config: { ...config, features: { ...config.features, authors: true } },
      children: createElement(ArticleLayout, { post: { ...post, authors }, pageUrl: "https://example.com/blog/article" }),
    }));
    expect(html).toContain('href="/blog/author/writer-profile"');
    expect(html).toContain('aria-label="About Test Writer"');
    expect(html).toContain('aria-label="About Test Team"');
    expect(html).toContain('href="https://www.linkedin.com/in/test-writer"');
    expect(html.indexOf("Test Writer")).toBeLessThan(html.indexOf("Test Team"));
    const profileHtml = renderToStaticMarkup(createElement(OpenBlogProvider, { config: { ...config, features: { authors: true } },
      children: createElement(AuthorBox, { author: authors[0]!, variant: "profile" }),
    }));
    expect(profileHtml).toContain("<h1");
    expect(profileHtml).toContain("Supplied author biography.");
    const hidden = renderToStaticMarkup(createElement(OpenBlogProvider, { config,
      children: createElement(AuthorBox, { author: authors[0]! }),
    }));
    expect(hidden).toBe("");
  });
  it("renders unique headings, shared cross-region links and reference-style links", () => {
    const html = render();
    expect(html).toContain('id="content-installation"');
    expect(html).toContain('id="faq-installation"');
    expect(html).toMatch(/<a href="#content-body"[^>]*>Back<\/a>/);
    expect(html).toMatch(/<a href="#article-faq"[^>]*>FAQ<\/a>/);
    expect(html.match(/href="\/guide"/g)).toHaveLength(2);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
  });

  it("renders sharing once in either placement and latest independently", () => {
    const sidebar = render();
    expect(sidebar.match(/aria-label="Share"/g)).toHaveLength(1);
    expect(sidebar).not.toContain("<details");
    const shareSection = sidebar.match(/<section aria-label="Share"[^>]*>([\s\S]*?)<\/section>/)![1];
    expect(shareSection.match(/<(?:button|a)\b/g)).toHaveLength(4);
    expect(shareSection).toContain('title="Share on Facebook"');
    expect(sidebar.indexOf('aria-label="Share"')).toBeGreaterThan(sidebar.indexOf('aria-label="Table of contents"'));
    expect(sidebar).not.toContain('aria-label="Latest articles"');
    const hero = render({ ...config, article: { sharePlacement: "hero", heroLayout: "stacked" }, components: { optional: { latestPosts: true, relatedPosts: false } } });
    expect(hero.match(/aria-label="Share"/g)).toHaveLength(1);
    expect(hero.indexOf('aria-label="Share"')).toBeLessThan(hero.indexOf("</header>"));
    expect(hero).toContain('aria-label="Latest articles"');
    expect(hero).toContain("Newer article");
    expect(hero).not.toContain('aria-label="Related articles"');
  });

  it("normalizes a relative cover without using the configured production origin", () => {
    const html = renderToStaticMarkup(createElement(FeaturedImage, { src: "images/cover.png", alt: "Cover" }));
    expect(html).toContain("%2Fimages%2Fcover.png");
    expect(html).not.toContain("example.com");
  });
});

it("renders host slots, typed fields, video captions and reading progress together", () => {
  const configWithType = { ...config, discovery: { progress: true },
    contentTypes: { demo: { label: "Demo", fields: { model: "Model" } } } };
  const html = renderToStaticMarkup(createElement(OpenBlogProvider, { config: configWithType,
    children: createElement(ArticleLayout, { post: { ...post, kind: "demo", fields: { model: "A123" },
      video: { src: "/demo.mp4", captions: "/demo.vtt", title: "Sample" } },
      slots: { afterArticle: createElement("a", { href: "/register" }, "Join"), articleSidebar: "Host sidebar" },
      pageUrl: "https://example.com/blog/article" }),
  }));
  for (const value of ["<progress", "/register", "Host sidebar", "A123", "/demo.vtt", "/blog/collections/kind/demo"])
    expect(html).toContain(value);
});

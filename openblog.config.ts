import { defineConfig } from "@openblog/core";

const config = defineConfig({
  i18n: process.env.OPENBLOG_LOCALES ? {
    locales: process.env.OPENBLOG_LOCALES.split(",").map(tag => tag.trim()),
    prefixDefault: process.env.OPENBLOG_PREFIX_DEFAULT === "1",
  } : undefined,
  siteId: process.env.OPENBLOG_SITE_ID,
  discovery: { search: true, progress: true },
  site: {
    name: "Open Blog",
    tagline: "Open source CMS for blogs",
    description:
      "OpenBlog is an open-source, Git-based blog module for product websites — Markdown in Git, Agent Skills, and SEO built in.",
    github: "https://github.com/kostja94/openblog",
    locale: "en-US",
    url: process.env.SITE_URL || "https://openblog.ai",
  },

  chrome: {
    mode: "openblog-default",
    logo: "/brand/openblog-logo.svg",
    logoAlt: "Open Blog",
  },

  /**
   * Theme preset (six-axis) or referenceUrl for inference.
   * Run: npm run theme:infer -- --url https://yourproduct.com/blog
   * Then: npm run theme:sync
   */
  theme: {
    preset: "vercel-geist",
    // referenceUrl: "https://vercel.com/blog",
    colorMode: "system",
    strategy: "hybrid",
  },

  content: {
    adapter: "local-md",
    options: {
      dir: process.env.OPENBLOG_CONTENT_DIR || "content/blog",
    },
  },

  features: {
    categories: true,
    tags: true,
    authors: true,
    rss: true,
  },

  components: {
    required: [
      "breadcrumbs",
      "post-title",
      "post-meta",
      "post-dek",
      "featured-image",
      "markdown",
    ],
    optional: {
      toc: true,
      relatedPosts: true,
      shareBar: true,
      tagsList: true,
      tldr: true,
      xEmbed: false,
      authorBox: true,
      prevNext: false,
    },
  },
});

export default config;

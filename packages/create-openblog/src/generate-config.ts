export function formatSiteName(dirName: string): string {
  return dirName
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function generateOpenBlogConfig(options: {
  siteName: string;
  preset: string;
}): string {
  const { siteName, preset } = options;

  return `import { defineConfig } from "@openblog/core";

const config = defineConfig({
  siteId: process.env.OPENBLOG_SITE_ID,
  discovery: { search: true, progress: true },
  site: {
    name: ${JSON.stringify(siteName)},
    tagline: "A Git-based blog powered by OpenBlog",
    description:
      "An open-source blog built with OpenBlog — Markdown in Git, SEO built in, and agent-ready.",
    locale: "en-US",
    // SITE_URL sets the origin; set site.url only to explicitly override it.
  },

  chrome: {
    mode: "openblog-default",
    logoAlt: ${JSON.stringify(siteName)},
  },

  theme: {
    preset: ${JSON.stringify(preset)},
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
`;
}

import type { OpenBlogConfig, PostFrontmatter } from "@openblog/core";

// Merge into your project config. The default template makes no analytics calls.
export const extensions = {
  discovery: { progress: true, search: true },
  siteId: "docs",
  cta: { href: "/start", label: "Get started", track: true },
  contentTypes: { walkthrough: { label: "Walkthrough", fields: { level: "Experience level" } } },
  theme: { preset: "vercel-geist", overrides: {
    colors: { accent: "#176452" }, typography: { sans: "Inter, system-ui, sans-serif" },
    spacing: { "container-max": "1120px" },
  } },
} satisfies Partial<OpenBlogConfig>;

// Supply your own video and captions under public/media before using these fields.
export const walkthrough = {
  kind: "walkthrough", fields: { level: "Beginner" }, sites: ["docs", "learn"],
  topics: ["onboarding"], series: { id: "first-steps", order: 1 },
  video: { title: "Your first post", src: "/media/start.mp4", captions: "/media/start.vtt" },
} satisfies Partial<PostFrontmatter>;

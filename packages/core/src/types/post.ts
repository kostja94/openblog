import { z } from "zod";

import type { ResolvedFeatures } from "../config/types";
import { authorIdSchema, type AuthorProfile } from "./author";
import { categoryProfileSchema, type ResolvedCategory } from "./category";

export const ARTICLE_TYPE_LABELS = { tutorial: "Tutorial", guide: "Guide", "case-study": "Case study", opinion: "Opinion", "product-introduction": "Product introduction", announcement: "Announcement", comparison: "Comparison", reference: "Reference" } as const;
type ArticleType = keyof typeof ARTICLE_TYPE_LABELS;
export const articleTypeSchema = z.enum(Object.keys(ARTICLE_TYPE_LABELS) as [ArticleType, ...ArticleType[]]);

const calendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD")
  .refine((value) => { const date = new Date(`${value}T00:00:00Z`); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value; }, "use a real calendar date");

const key = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Expected a kebab-case ID");
const keys = z.array(key).min(1).refine(ids => new Set(ids).size === ids.length, "Duplicate ID");
const media = z.string().refine(value => {
  if (/[\s\\\u0000-\u001f]/.test(value)) return false;
  if (/^\/(?!\/)/.test(value)) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}, "Use an HTTPS or root-relative media URL");

export const postFrontmatterBaseSchema = z.object({
  featured: z.boolean().optional(),
  pin: z.number().int().positive().optional(),
  topics: keys.optional(),
  series: z.object({ id: key, order: z.number().int().positive() }).strict().optional(),
  related: keys.optional(),
  sites: keys.optional(),
  kind: key.optional(),
  fields: z.record(key, z.string().trim().min(1)).optional(),
  video: z.object({ src: media, captions: media, poster: media.optional(), title: z.string().trim().min(1) }).strict().optional(),
  translationKey: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1),
  description: z.string().trim().min(80).max(320),
  /** Reader-facing introduction, independent of the SEO description. */
  dek: z.string().trim().min(1),
  /** Independently authored collection/feed summary. */
  excerpt: z.string().trim().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be kebab-case")
    .refine((slug) => !["page", "category", "author"].includes(slug), "slug is reserved for blog navigation: page, category, author"),
  date: calendarDate,
  updated: calendarDate.optional(),
  authors: z.array(authorIdSchema).min(1).refine((ids) => new Set(ids).size === ids.length, "author IDs must be unique").optional(),
  category: z.never({ invalid_type_error: "Use categories: [category-id], not category" }).optional(),
  categories: z.array(categoryProfileSchema.shape.id).min(1).refine((ids) => new Set(ids).size === ids.length, "category IDs must be unique").optional(),
  articleType: articleTypeSchema.optional(),
  tags: z.array(z.string().trim().min(1)).refine((tags) => new Set(tags.map(normalizeTag)).size === tags.length, "tags must be unique").optional().default([]),
  draft: z.boolean().optional().default(false),
  /** Independent featured image URL (preferred for OG / list cards) */
  cover: z.union([
    z.string().url().refine((value) => /^https?:\/\//i.test(value), "cover URL must use HTTP(S)"),
    z.string().startsWith("/").refine((value) => !value.startsWith("//"), "cover must be a root-local path, not a protocol-relative URL"),
  ]).optional(),
  /** Reject a second authoring location instead of silently discarding it. */
  tldr: z.never({ invalid_type_error: "Write TLDR in the Markdown ## TL;DR section, not frontmatter" }).optional(),
});

export function createPostFrontmatterSchema(features: ResolvedFeatures) {
  return postFrontmatterBaseSchema.superRefine((data, ctx) => {
    if (data.updated && data.updated < data.date) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "updated must not precede date", path: ["updated"] });
    if (features.categories && !data.categories?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "categories is required when features.categories is enabled",
        path: ["categories"],
      });
    }

    if (features.authors && !data.authors?.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "authors is required when features.authors is enabled",
        path: ["authors"],
      });
    }
  });
}

const allFeaturesEnabled: ResolvedFeatures = {
  categories: true,
  tags: true,
  authors: true,
  rss: true,
};

/** Default schema with all features enabled. */
export const postFrontmatterSchema = createPostFrontmatterSchema(allFeaturesEnabled);

export type PostFrontmatter = z.infer<typeof postFrontmatterBaseSchema>;

export function validatePostFrontmatter(data: unknown, features: ResolvedFeatures) {
  return createPostFrontmatterSchema(features).safeParse(data);
}

export interface PostMeta extends Pick<PostFrontmatter, "featured" | "pin" | "topics" | "series" | "related" | "kind" | "fields" | "video"> {
  locale?: string;
  translationKey?: string;
  slug: string;
  title: string;
  description: string;
  dek: string;
  excerpt: string;
  date: string;
  updated?: string;
  authors: AuthorProfile[];
  categories: ResolvedCategory[];
  articleType?: z.infer<typeof articleTypeSchema>;
  tags: string[];
  draft: boolean;
  readingMinutes: number;
  /** Explicit cover from frontmatter `cover` */
  cover?: string;
  /** Shared featured image, sourced only from explicit frontmatter cover. */
  coverImage?: string;
}

export interface Post extends PostMeta {
  content: string;
}

export interface BlogIndexData {
  featured: PostMeta | null;
  latest: PostMeta[];
  byCategory: Record<string, PostMeta[]>;
  categories: { slug: string; name: string; count: number }[];
  articleCount: number;
  pagination?: import("../utils/pagination").ArchivePagination;
}

export interface AdjacentPosts {
  prev: PostMeta | null;
  next: PostMeta | null;
}

export function normalizeTag(tag: string): string {
  return tag.trim().normalize("NFKC").toLowerCase();
}

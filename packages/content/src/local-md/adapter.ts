import fs from "fs";
import path from "path";

import { belongsToSite, parseMarkdownFrontmatter } from "./frontmatter";
import { loadAuthorDirectory, resolvePostAuthors } from "./authors";
import { loadCategoryDirectory, resolvePostCategory } from "./categories";

import {
  createPostFrontmatterSchema,
  postFrontmatterBaseSchema,
  getReadingMinutes,
  stripDuplicateH1,
  type Post,
  type ResolvedFeatures,
} from "@openblog/core";

import type { ContentAdapter } from "../types";

const ALL_FEATURES_ENABLED: ResolvedFeatures = {
  categories: true,
  tags: true,
  authors: true,
  rss: true,
};

export interface LocalMdAdapterOptions {
  /** Absolute path to the content directory */
  contentDir: string;
  features?: ResolvedFeatures;
  locale?: string;
  siteId?: string;
  /** Base blog directory with sibling authors/ and categories/. */
  taxonomyRoot?: string;
  /** Defaults to a snapshot outside development. */
  cache?: boolean;
}

function parseFile(filePath: string, features: ResolvedFeatures,
  directory: ReturnType<typeof loadCategoryDirectory>, authors: ReturnType<typeof loadAuthorDirectory>,
  locale?: string, siteId?: string, raw = fs.readFileSync(filePath, "utf8")): Post | undefined {
  const { data, content } = parseMarkdownFrontmatter(raw);
  if (!belongsToSite(data, siteId)) return undefined;
  const parsed = createPostFrontmatterSchema(features).parse(data);
  const slugFromFile = path.basename(filePath, ".md");

  if (parsed.slug !== slugFromFile) {
    throw new Error(
      `Slug mismatch in ${filePath}: frontmatter "${parsed.slug}" vs filename "${slugFromFile}"`,
    );
  }

  const body = stripDuplicateH1(content, parsed.title);
  const coverImage = parsed.cover;
  const categories = features.categories ? parsed.categories!.map((id) => resolvePostCategory(id, directory)) : [];

  return {
    locale,
    featured: parsed.featured, pin: parsed.pin, topics: parsed.topics, series: parsed.series,
    related: parsed.related, video: parsed.video, kind: parsed.kind, fields: parsed.fields,
    translationKey: parsed.translationKey,
    slug: parsed.slug,
    title: parsed.title,
    description: parsed.description,
    dek: parsed.dek,
    excerpt: parsed.excerpt,
    date: parsed.date,
    updated: parsed.updated,
    authors: features.authors ? resolvePostAuthors(parsed.authors!, authors) : [],
    categories,
    articleType: parsed.articleType,
    tags: parsed.tags ?? [],
    draft: parsed.draft ?? false,
    readingMinutes: getReadingMinutes(body),
    cover: parsed.cover,
    coverImage,
    content: body,
  };
}

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

export type DatabaseOptions = Omit<LocalMdAdapterOptions, "contentDir" | "taxonomyRoot"> & {
  taxonomyRoot: string;
  locale: string;
  /** Supply a parameterized, read-only query returning YAML + Markdown rows. */
  readRows: (locale: string) => readonly { slug: string; markdown: string }[];
};

export function createDatabaseAdapter(options: DatabaseOptions) {
  return makeAdapter({ ...options, contentDir: options.taxonomyRoot }, options.readRows);
}

export function createLocalMdAdapter(options: LocalMdAdapterOptions) {
  return makeAdapter(options);
}

function makeAdapter(options: LocalMdAdapterOptions, readRows?: DatabaseOptions["readRows"]): ContentAdapter & { invalidate(): void } {
  const { contentDir, features = ALL_FEATURES_ENABLED, taxonomyRoot = contentDir,
    cache = process.env.NODE_ENV !== "development" } = options;

  function build() {
    const files = new Map<string, string | undefined>();
    if (readRows) {
      for (const { slug, markdown } of readRows(options.locale!)) {
        const file = postFrontmatterBaseSchema.shape.slug.parse(slug) + ".md";
        if (files.has(file) || typeof markdown !== "string") throw new Error("Invalid database row: " + file);
        files.set(file, markdown);
      }
    } else if (fs.existsSync(contentDir)) {
      for (const file of fs.readdirSync(contentDir)) if (file.endsWith(".md")) files.set(file, undefined);
    }
    const authors = features.authors ? loadAuthorDirectory(taxonomyRoot) : new Map();
    const categories = features.categories ? loadCategoryDirectory(taxonomyRoot) : new Map();
    const all = [...files.keys()].sort().map(file => {
      try { return freeze(parseFile(path.join(contentDir, file), features, categories, authors, options.locale, options.siteId, files.get(file))); }
      catch (error) { throw new Error(path.join(contentDir, file) + ": " + String(error)); }
    }).filter((p): p is Post => Boolean(p))
      .sort((a, b) => b.date.localeCompare(a.date));
    const keys = new Set<string>();
    for (const post of all) {
      const key = post.translationKey ?? post.slug;
      if (keys.has(key)) throw new Error("Duplicate translation key: " + key);
      keys.add(key);
    }
    return { all, published: all.filter(post => !post.draft), bySlug: new Map(all.map(post => [post.slug, post])) };
  }
  let snapshot: ReturnType<typeof build> | undefined;
  function index() { return cache ? (snapshot ??= build()) : build(); }
  return {
    invalidate() { snapshot = undefined; },
    listPosts(includeDrafts = false) {
      const data = index();
      return (includeDrafts ? data.all : data.published).slice();
    },
    getPost(slug, includeDrafts = false) {
      if (!postFrontmatterBaseSchema.shape.slug.safeParse(slug).success) return undefined;
      const post = index().bySlug.get(slug);
      return post?.draft && !includeDrafts ? undefined : post;
    },
  };
}

export function resolveContentDir(cwd: string, relativeDir: string): string {
  return path.join(cwd, relativeDir);
}

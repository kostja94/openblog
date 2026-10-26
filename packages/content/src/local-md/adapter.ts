import fs from "fs";
import path from "path";

import { parseMarkdownFrontmatter } from "./frontmatter";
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
}

function parseFile(filePath: string, features: ResolvedFeatures): Post {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = parseMarkdownFrontmatter(raw);
  const parsed = createPostFrontmatterSchema(features).parse(data);
  const slugFromFile = path.basename(filePath, ".md");

  if (parsed.slug !== slugFromFile) {
    throw new Error(
      `Slug mismatch in ${filePath}: frontmatter "${parsed.slug}" vs filename "${slugFromFile}"`,
    );
  }

  const body = stripDuplicateH1(content, parsed.title);
  const coverImage = parsed.cover;
  const directory = features.categories ? loadCategoryDirectory(path.dirname(filePath)) : new Map();
  const categories = features.categories ? parsed.categories!.map((id) => resolvePostCategory(id, directory)) : [];

  return {
    slug: parsed.slug,
    title: parsed.title,
    description: parsed.description,
    dek: parsed.dek,
    excerpt: parsed.excerpt,
    date: parsed.date,
    updated: parsed.updated,
    authors: features.authors ? resolvePostAuthors(parsed.authors!, loadAuthorDirectory(path.dirname(filePath))) : [],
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

export function createLocalMdAdapter(options: LocalMdAdapterOptions): ContentAdapter {
  const { contentDir, features = ALL_FEATURES_ENABLED } = options;

  return {
    listPosts(includeDrafts = false): Post[] {
      if (!fs.existsSync(contentDir)) {
        return [];
      }

      return fs
        .readdirSync(contentDir)
        .filter((file) => file.endsWith(".md"))
        .map((file) => parseFile(path.join(contentDir, file), features))
        .filter((post) => includeDrafts || !post.draft)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },

    getPost(slug: string, includeDrafts = false): Post | undefined {
      if (!postFrontmatterBaseSchema.shape.slug.safeParse(slug).success) return undefined;
      const filePath = path.join(contentDir, `${slug}.md`);
      if (!fs.existsSync(filePath)) {
        return undefined;
      }

      const post = parseFile(filePath, features);
      if (post.draft && !includeDrafts) {
        return undefined;
      }

      return post;
    },
  };
}

export function resolveContentDir(cwd: string, relativeDir: string): string {
  return path.join(cwd, relativeDir);
}

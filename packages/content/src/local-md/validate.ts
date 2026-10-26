import fs from "fs";
import path from "path";

import { parseMarkdownFrontmatter } from "./frontmatter";
import { loadAuthorDirectory, resolvePostAuthors } from "./authors";
import { loadCategoryDirectory, resolvePostCategory } from "./categories";
import {
  type ResolvedFeatures,
  validatePostFrontmatter,
  validateArticleContent,
  stripDuplicateH1,
} from "@openblog/core";

const ALL_FEATURES_ENABLED: ResolvedFeatures = {
  categories: true,
  tags: true,
  authors: true,
  rss: true,
};

export interface ValidateLocalMdResult {
  ok: boolean;
  fileCount: number;
  errors: string[];
}

export function validateLocalMdContentDir(
  contentDir: string,
  features: ResolvedFeatures = ALL_FEATURES_ENABLED,
): ValidateLocalMdResult {
  const errors: string[] = [];

  if (!fs.existsSync(contentDir)) {
    return {
      ok: false,
      fileCount: 0,
      errors: [`Content directory not found: ${contentDir}`],
    };
  }

  const files = fs.readdirSync(contentDir).filter((file) => file.endsWith(".md"));

  for (const file of files) {
    const filePath = path.join(contentDir, file);
    const raw = fs.readFileSync(filePath, "utf8");
    let data: unknown;
    let content: string;
    try {
      ({ data, content } = parseMarkdownFrontmatter(raw));
    } catch (error) {
      errors.push(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }
    const slugFromFile = path.basename(file, ".md");

    const result = validatePostFrontmatter(data, features);
    if (!result.success) {
      errors.push(`✗ ${file}: ${JSON.stringify(result.error.format())}`);
      continue;
    }

    if (result.data.slug !== slugFromFile) {
      errors.push(
        `✗ ${file}: slug "${result.data.slug}" does not match filename "${slugFromFile}"`,
      );
      continue;
    }
    for (const error of validateArticleContent(stripDuplicateH1(content!, result.data.title), !result.data.draft)) errors.push(`✗ ${file}: ${error}`);
    if (features.authors) {
      try { resolvePostAuthors(result.data.authors!, loadAuthorDirectory(contentDir)); }
      catch (error) { errors.push(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`); }
    }
    if (features.categories) {
      try { const directory = loadCategoryDirectory(contentDir); result.data.categories!.forEach((id) => resolvePostCategory(id, directory)); }
      catch (error) { errors.push(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`); }
    }
  }

  return {
    ok: errors.length === 0,
    fileCount: files.length,
    errors,
  };
}

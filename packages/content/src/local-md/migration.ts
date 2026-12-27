import fs from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import { validatePostFrontmatter, validateArticleContent, stripDuplicateH1, type ResolvedFeatures } from "@openblog/core";
import { belongsToSite, parseMarkdownFrontmatter } from "./frontmatter";
import { loadAuthorDirectory } from "./authors";
import { loadCategoryDirectory } from "./categories";

export interface MigrationMap {
  authors?: Record<string, string>;
  categories?: Record<string, string>;
  articles?: Record<string, { dek?: string; excerpt?: string; description?: string }>;
}

/** Propose changes only. A caller may write candidates to a NEW review directory. */
export function planMigration(dir: string, taxonomyRoot: string, features: ResolvedFeatures, map: MigrationMap = {}, siteId?: string) {
  const authors = features.authors ? loadAuthorDirectory(taxonomyRoot) : new Map();
  const categories = features.categories ? loadCategoryDirectory(taxonomyRoot) : new Map();
  return fs.readdirSync(dir).filter(f => f.endsWith(".md")).sort().map(file => {
    const changes: string[] = [];
    const issues: string[] = [];
    const slug = file.slice(0, -3);
    try {
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const { data, content } = parseMarkdownFrontmatter(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected YAML mapping");
      if (!belongsToSite(data, siteId)) return undefined;
      const proposed = { ...data } as Record<string, unknown>;
      for (const [old, key] of [["author", "authors"], ["category", "categories"]] as const) {
        if (old in proposed && key in proposed) { issues.push("Resolve conflicting " + key); continue; }
        const value = proposed[old] ?? proposed[key];
        if (value === undefined) continue;
        const ids = (Array.isArray(value) ? value : [value]).map(label => {
          if (typeof label !== "string") { issues.push("Provide explicit IDs for " + key); return label; }
          const mapping = map[key] ?? {};
          const id = Object.hasOwn(mapping, label) ? mapping[label] : label;
          if (features[key] && !(key === "authors" ? authors : categories).has(id))
            issues.push("Map " + key + ": " + label);
          return id;
        });
        if (old in proposed || JSON.stringify(value) !== JSON.stringify(ids)) {
          changes.push(key);
          proposed[key] = ids;
          delete proposed[old];
        }
      }
      for (const key of ["description", "dek", "excerpt"] as const) {
        const value = map.articles?.[slug]?.[key];
        if (typeof value === "string" && value !== proposed[key]) {
          changes.push(key);
          proposed[key] = value;
        }
      }
      const result = validatePostFrontmatter(proposed, features);
      if (!result.success) for (const issue of result.error.issues)
        issues.push(issue.path.join(".") + ": " + issue.message);
      if (proposed.slug !== slug) issues.push("Confirm filename and slug before migrating URLs");
      if (result.success) issues.push(...validateArticleContent(stripDuplicateH1(content, result.data.title), !result.data.draft));
      const candidate = !issues.length && changes.length ? "---\n" + stringify(proposed) + "---\n" + content : undefined;
      return { file, changes, issues, candidate, cover: typeof proposed.cover === "string" ? proposed.cover : undefined };
    } catch (error) {
      return { file, changes, issues: [String(error)], candidate: undefined, cover: undefined };
    }
  }).filter((row): row is NonNullable<typeof row> => row !== undefined);
}

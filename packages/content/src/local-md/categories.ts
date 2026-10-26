import fs from "fs";
import path from "path";
import { categoryProfileSchema, getCategoryAncestors, type CategoryProfile, type ResolvedCategory } from "@openblog/core";

export function loadCategoryDirectory(contentDir: string): Map<string, CategoryProfile> {
  const directory = path.resolve(contentDir, "../categories");
  const categories = new Map<string, CategoryProfile>();
  const slugs = new Set<string>();
  if (!fs.existsSync(directory)) return categories;
  for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".json")).sort()) {
    const category = categoryProfileSchema.parse(JSON.parse(fs.readFileSync(path.join(directory, file), "utf8")));
    if (path.basename(file, ".json") !== category.id) throw new Error(`Category filename must match id: ${file}`);
    if (categories.has(category.id) || slugs.has(category.slug)) throw new Error(`Duplicate category identity or page slug: ${file}`);
    categories.set(category.id, category);
    slugs.add(category.slug);
  }
  for (const category of categories.values()) {
    getCategoryAncestors(category, categories);
  }
  return categories;
}

export function resolvePostCategory(id: string, directory: Map<string, CategoryProfile>): ResolvedCategory {
  const category = directory.get(id);
  if (!category) throw new Error(`Unknown category ID: ${id}. Add its record in content/categories.`);
  return { ...category, ancestors: getCategoryAncestors(category, directory) };
}

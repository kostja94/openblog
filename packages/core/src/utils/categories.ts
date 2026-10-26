import type { PostMeta } from "../types/post";
import type { CategoryProfile } from "../types/category";

/** Direct assignments stay ordered; ancestor expansion is derived, never authored twice. */
export function getPostCategories(post: Pick<PostMeta, "categories">, includeAncestors = false): CategoryProfile[] {
  const items = post.categories.flatMap((category) => includeAncestors ? [...(category.ancestors ?? []), category] : [category]);
  return [...new Map(items.map((category) => [category.id, category])).values()];
}

export function getCategoryAncestors(category: CategoryProfile, directory: ReadonlyMap<string, CategoryProfile>): CategoryProfile[] {
  const ancestors: CategoryProfile[] = [];
  const seen = new Set([category.id]);
  let parent = category.parent;
  while (parent) {
    if (seen.has(parent)) throw new Error(`Category hierarchy cycle: ${category.id}`);
    seen.add(parent);
    const record = directory.get(parent);
    if (!record) throw new Error(`Unknown parent category ID: ${parent}`);
    ancestors.unshift(record);
    parent = record.parent;
  }
  return ancestors;
}

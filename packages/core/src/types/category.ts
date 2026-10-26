import { z } from "zod";

const key = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "category IDs and slugs must be kebab-case");

export const categoryProfileSchema = z.object({
  id: key,
  slug: key,
  name: z.string().trim().min(1),
  intro: z.string().trim().min(1),
  description: z.string().trim().min(1).max(320),
  parent: key.optional(),
}).strict();

export type CategoryProfile = z.infer<typeof categoryProfileSchema>;
export type ResolvedCategory = CategoryProfile & { ancestors?: CategoryProfile[] };

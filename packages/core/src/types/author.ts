import { z } from "zod";

export const authorIdSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "author identity must be kebab-case");
const webUrl = z.string().url().refine((value) => /^https?:\/\//i.test(value), "use an HTTP(S) URL");
export const authorProfileSchema = z.object({
  id: authorIdSchema,
  slug: authorIdSchema,
  name: z.string().trim().min(1),
  type: z.enum(["Person", "Organization"]),
  bio: z.string().trim().min(1).optional(),
  avatar: z.union([webUrl, z.string().regex(/^\/(?!\/)/)]).optional(),
  experience: z.array(z.string().trim().min(1)).optional(),
  linkedin: webUrl.refine((value) => {
    const host = new URL(value).hostname.toLowerCase();
    return host === "linkedin.com" || host.endsWith(".linkedin.com");
  }, "use a genuine LinkedIn URL").optional(),
  sameAs: z.array(webUrl).optional(),
}).strict();

export type AuthorProfile = z.infer<typeof authorProfileSchema>;

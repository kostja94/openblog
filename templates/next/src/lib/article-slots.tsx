import type { ArticleSlots } from "@openblog/components";
import type { Post } from "@openblog/core";
import { ArticleCta } from "@/components/article-cta";
import { config } from "./openblog-config";

// Host-owned composition. Pass rendered nodes across the server/client boundary.
export function articleSlots(post: Post): ArticleSlots {
  return { afterArticle: config.cta && <ArticleCta {...config.cta} slug={post.slug} /> };
}

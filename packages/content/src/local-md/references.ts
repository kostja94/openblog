import fs from "node:fs";
import path from "node:path";
import { archivePagePath, extractArticleSections, extractMarkdownReferences, extractToc, getArchivePagination, getPostCategories, type Post, type SiteHelpers } from "@openblog/core";

type Options = { publicDir: string; extractTldr: boolean; inspectImage?: (pathname: string) => Promise<unknown> };
const fileExtension = /\.(?:avif|gif|jpe?g|png|svg|webp|ico|pdf|zip|gz|csv|txt|json|xml|docx?|xlsx?|pptx?|mp[34]|webm|ogg|wav|woff2?)$/i;

function articleAnchors(post: Post, extractTldr: boolean) {
  const sections = extractArticleSections(post.content, extractTldr);
  const ids = new Set([
    ...extractToc(sections.body, "content-").map((item) => item.id),
    ...extractToc(sections.faq?.content ?? "", "faq-").map((item) => item.id),
    ...extractToc(sections.tldr ?? "", "summary-").map((item) => item.id),
    ...(sections.faq ? ["article-faq"] : []), ...(sections.tldr ? ["article-summary"] : []),
  ]);
  return { ids, aliases: sections.links };
}

/** Offline checks for published Markdown only. Host-site pages and external URLs are not crawled. */
export async function validatePostReferences(posts: Post[], site: SiteHelpers, options: Options) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const published = posts.filter((post) => !post.draft);
  const pathname = (url: string) => decodeURIComponent(new URL(url, site.runtime.siteUrl).pathname).replace(/\/$/, "") || "/";
  const routes = new Set<string>();
  const generatedImages = new Set<string>();
  const articles = new Map<string, Post>();
  function archive(base: string, total: number) {
    for (let page = 1; page <= getArchivePagination(total).pageCount; page++) routes.add(pathname(site.absoluteUrl(archivePagePath(base, page))));
  }
  archive(site.blogPath(), published.length);
  for (const post of published) {
    const route = pathname(site.absoluteUrl(site.postPath(post.slug)));
    articles.set(route, post); routes.add(route);
    if (post.coverImage?.startsWith("/")) { routes.add(`${route}/og.png`); generatedImages.add(`${route}/og.png`); }
  }
  if (site.runtime.features.categories) {
    const categories = new Map(published.flatMap((post) => getPostCategories(post, true)).map((category) => [category.slug, category]));
    for (const slug of categories.keys()) archive(site.categoryPath(slug), published.filter((post) => getPostCategories(post, true).some((category) => category.slug === slug)).length);
  }
  if (site.runtime.features.authors) for (const author of published.flatMap((post) => post.authors)) routes.add(pathname(site.absoluteUrl(site.authorPath(author.slug))));
  routes.add(pathname(site.absoluteUrl(site.blogPath("sitemap.xml"))));
  if (site.runtime.features.rss) routes.add(pathname(site.absoluteUrl(site.blogPath("rss.xml"))));
  const blogRoot = pathname(site.absoluteUrl(site.blogPath()));
  const origin = new URL(site.runtime.siteUrl).origin;
  const anchorCache = new Map<string, ReturnType<typeof articleAnchors>>();
  const checkedAssets = new Map<string, Promise<void>>();
  async function checkAsset(localPath: string, image: boolean) {
    const cacheKey = `${image}:${localPath}`;
    if (!checkedAssets.has(cacheKey)) checkedAssets.set(cacheKey, (async () => {
      const root = fs.realpathSync(options.publicDir);
      const candidate = path.resolve(root, `.${localPath}`);
      const relative = path.relative(root, candidate);
      if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Asset path must remain inside public/");
      if (!fs.existsSync(candidate)) throw new Error(`Local file not found: ${localPath}`);
      const actual = fs.realpathSync(candidate);
      const actualRelative = path.relative(root, actual);
      if (actualRelative.startsWith("..") || path.isAbsolute(actualRelative)) throw new Error("Asset symlink must remain inside public/");
      if (!fs.statSync(actual).isFile()) throw new Error(`Asset is not a file: ${localPath}`);
      if (image && options.inspectImage) await options.inspectImage(localPath.split("/").map(encodeURIComponent).join("/"));
    })());
    await checkedAssets.get(cacheKey);
  }
  for (const post of published) {
    const parsed = extractMarkdownReferences(post.content);
    warnings.push(...parsed.warnings.map((message) => `${post.slug}.md: ${message}`));
    const articleUrl = site.absoluteUrl(site.postPath(post.slug));
    for (const ref of parsed.references) {
      const location = `${post.slug}.md: body line ${ref.line}`;
      try {
        if (/^(?:mailto|tel):/i.test(ref.url) && ref.kind === "link") continue;
        const target = new URL(ref.url, articleUrl);
        if (!/^https?:$/.test(target.protocol)) throw new Error(`Unsupported ${ref.kind} URL: ${ref.url}`);
        if (target.origin !== origin) continue;
        const targetPath = pathname(target.href);
        const managed = blogRoot === "/" || targetPath === blogRoot || targetPath.startsWith(`${blogRoot}/`);
        if (ref.kind === "image" || (!routes.has(targetPath) && fileExtension.test(targetPath))) {
          if (!generatedImages.has(targetPath)) await checkAsset(targetPath, ref.kind === "image");
          continue;
        }
        if (!managed) continue;
        if (!routes.has(targetPath)) throw new Error(`Blog destination is missing, disabled, unpublished or out of range: ${ref.url}`);
        const targetPost = articles.get(targetPath);
        if (target.hash && target.hash !== "#" && targetPost) {
          let anchors = anchorCache.get(targetPost.slug);
          if (!anchors) { anchors = articleAnchors(targetPost, options.extractTldr); anchorCache.set(targetPost.slug, anchors); }
          const id = decodeURIComponent(target.hash.slice(1));
          const renderedId = ref.url.startsWith("#") ? anchors.aliases[id] ?? id : id;
          if (!anchors.ids.has(renderedId)) throw new Error(`Article anchor does not exist: ${ref.url}`);
        }
      } catch (error) { errors.push(`${location}: ${error instanceof Error ? error.message : String(error)}`); }
    }
  }
  return { errors, warnings };
}

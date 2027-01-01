# OpenBlog optional features

Categories, tags, authors, and RSS are **optional** — not every blog needs them. Control everything from the `features` block in `openblog.config.ts`. Routes, validation, SEO, and UI stay in sync when you toggle a feature off.

## Article media handoff

Choose the reader task and placement before preparing an asset. Check the installed edition and theme. Use the existing post and Markdown syntax. The table describes the default renderer, without adding required fields.

| Task and placement | Existing representation | Verify or return to the author |
| --- | --- | --- |
| Identify an article in the header | Post cover | Check the selected layout, crop and social preview separately. |
| Inspect a diagram in the body | Standalone image, optionally linked to the original | Supply meaningful alt text and an authored title for a visible caption. Keep complex groupings in accessible text. See [image behavior](#optional-components-componentsoptional). |
| Show an image inside a sentence | Inline Markdown image | Keep the surrounding sentence intact. Do not depend on a separate figure caption. |
| Compare values or provide a file | GFM table or a descriptive attachment link | Preserve headers, units and access to the source. Check local files and test remote destinations separately. |
| Play an article-level video | Post video with title, source and captions, optionally a poster | Confirm caption language, playback and source access. This slot precedes the body. It cannot promise playback inside a requested paragraph. |
| Show an X post in the body | Standalone status link with `components.optional.xEmbed` enabled | The default is off. Keep context in its own paragraphs. Test the source link without scripts and preserve subsequent headings and prose. Links within sentences stay inline. |
| Cite another external post or include custom interaction | Context plus a source link, or a verified host extension | Use the link only if it preserves the task. Keep adjacent prose intact. A custom field slot does not establish arbitrary inline block support. |

Check the source, parsed content and rendered edition separately. Compare the heading, body text and link after the media with the draft. Test the unavailable state as well as normal loading. If a fallback loses essential meaning, return the placement decision to the author before publication.

### Authoring figures and X posts

For a dense image such as a market map, keep a searchable list of groups in the article. Link the figure to a readable original when the column is too narrow. Replace the example paths with published assets.

```markdown
[![Review tools grouped by task](/media/review.webp "Groups reflect workflow, without ranking.")](/media/review-full.png)
```

The image description identifies the content. The optional title supplies the visible caption for a standalone figure. Keep any claim that depends on a particular detail in nearby prose. Check the original link and caption in the selected theme.

A standalone unlinked image opens its source in a native dialog when available. Close or Escape returns focus to the image. Without scripting the link opens the source directly. Authored links, including links to X posts, keep their destination. Inline images stay in the sentence.

When importing responsive images, inspect the selected preview as well as the default URL and the full-size destination. Markdown may lose the responsive candidates. Verify the chosen preview loads in the target edition and give a linked image a meaningful accessible name even when its pixels are unavailable.

For a citation, link the source within a sentence. To request an embed, put the public status URL alone in a paragraph with blank lines on both sides. Keep the author, date, observation and limitations in separate prose. Use the actual post ID and verify quoted replies independently. Never paste a provider script into the article.

With embedding disabled, expect an ordinary link. When enabled, “View post on X” stays outside the widget, including without JavaScript. Each post owns its own mount and timeout. A mounted frame does not establish that the post is readable. Verify the actual source and surrounding text in every language. Return unavailable evidence to the author.

### Media integration progress

In the OpenBlog source repository, the [contract index](./component-model.md) describes implemented page and component contracts. Maintain the [manifest](https://github.com/kostja94/openblog/blob/main/integrations/agent-contracts.json) only for verified implementations. Regenerate the index with `npm run contracts:generate` after mapping changes and verify with `npm run contracts:check`. Neither an existing HTML element nor a catalog entry proves conformance.

3A covers authoring and review guidance. The article pilot used the vercel-geist preset in the Markdown renderer.

- 3B covers linked figures, consecutive post identities, inline citations, code and surrounding text in the Markdown suite. Static output verifies fallback markup only.
- 3C adds full-size viewing and a persistent source link with isolated widget recovery. Check installed versions before relying on either behavior.
- 3D compared native Markdown and converted article passages at 390 and 1280 CSS pixels. Keep repeated citations, consecutive replies and later updates in order. Offline tests use original sample text and placeholder IDs. Check live availability separately.

Pending follow-ups

- P1 Images and X embeds. Compare mobile preview and original readability across themes. Check accessible names, focus return and continuity when adjacent posts load late or become unavailable.
- P1 Video, audio and animated images. Check article-level and in-body placement, captions, transcripts, pause controls and blocked playback before extending the authoring format.
- P2 Charts, interactive examples, attachments and spatial content. Verify portable text or table alternatives, keyboard use and downloadable files against real posts before adding fields.

Keep each host's implementation gaps in its existing project record. These priorities do not enable new block types.

## Approved author and taxonomy contract

Author identity records, ordered multi-author attribution, cards, profile pages, RSS/sitemap, and shared Schema are implemented. Categories support ordered multiple assignments and optional parent relationships; independent article types are implemented. Tag archives are removed. Biography assistance remains deferred. The sections below describe current runtime behavior.

### Real authors and evidence-based biographies

- Support an ordered list of authors per article, with one author as the ordinary case. Reviewers, interview subjects, and acknowledgements are separate roles, not additional authors by default.
- Maintain real people and real organizations/editorial teams in an independent author directory; articles reference stable author IDs. Names may change without changing identity; the author-page address is managed separately. Unknown author references fail validation instead of creating empty profiles. This is publishing attribution, not a login or permissions system.
- Author cards and independent author pages both exist and read the same profile. Profiles may include a name, image, biography, relevant experience, and genuine external identity links; do not invent missing credentials, affiliations, employment, or achievements.
- Optional biography assistance accepts user-supplied social URLs, experience, or existing descriptions and proposes a draft using supplied or actually retrieved evidence only. If a profile cannot be accessed, request source text rather than inferring facts from the URL. Require confirmation before saving the proposed biography. Do not create fictional AI authors; drafting a biography about a real person is distinct from fabricating an identity.
- Support a genuine LinkedIn profile link on the author card/page. Keep identity links consistent with the actual author, and retain enough source context to check biographical claims without automatically publishing raw personal source material.
- The author's profile is also the source for structured data: use Person for a person and Organization for an organization, a stable author-page identity, and sameAs for appropriate genuine external identity URLs such as LinkedIn. Article author references preserve every credited author's order and refer to the same entities shown in the UI; authorship and publisher are different relationships.
- Treat this work as truthful attribution and evidence supporting the publication's E-E-A-T goals, not as an automatic authority badge or a promise of rankings from adding a biography or Schema.

### Classification and archive pages

- Categories are maintained topics with independent category archive pages and their own introductions, metadata, and article collections.
- Tags remain cross-topic metadata and may be displayed as non-link labels or used for related-content matching. Tags do not have independent archive pages or tag URLs in navigation, sitemap, or tag-page structured data. This does not mean deleting tags or disabling all tag-based functionality.
- Article type is separate from category, tags, featured status, and layout.
- One topic taxonomy supports ordered multiple assignments, without a separate primary category. Optional parent relationships automatically include descendant articles in parent archives, with deduplication. IDs and flat category URLs remain independent of display names and hierarchy.
- Optional `articleType` uses the centrally defined tutorial, guide, case-study, opinion, product-introduction, announcement, comparison, or reference values. UI labels and Schema `genre` share this definition. Missing types are not inferred, and types do not create archive pages or select layouts.

## Configuration

```ts
features: {
  categories: true, // category archive routes + badges/links on posts and lists
  tags: true,       // non-link labels + article Schema keywords; no archive routes
  authors: true,    // author archive routes + author UI in post-meta / authorBox
  rss: true,        // /blog/rss.xml feed
},
```

**Defaults: all `true`**. Omit the `features` block to enable these capabilities; tags never generate archive routes.

## `features` vs `components.optional`

| Layer | Purpose | Example |
|-------|---------|---------|
| **`features`** | Site-level switches: routes, frontmatter validation, SEO, sitemap, RSS | `features.categories: false` → no category routes, badges, or sitemap entries |
| **`components.optional`** | Post-page UI toggles (when the feature is enabled) | `optional.toc: true` → show table of contents |

**Coupling rules:**

- `features.tags === false` → `tagsList` forced off, even if `components.optional.tagsList: true`
- `features.authors === false` → `authorBox` forced off; `post-meta` hides author name

Other optional components (`toc`, `shareBar`, `relatedPosts`, etc.) are not gated by `features`.

## Behavior when a feature is disabled

### `categories: false`

- Route `/blog/category/[slug]` returns 404
- Frontmatter `categories` becomes optional; resolved category output is an empty list
- Sitemap excludes category archive URLs
- Category archive breadcrumbs, CategoryBadge, and list-card category links hidden; the article's Home → Blog → article breadcrumb remains
- Blog home Categories section hidden

### `tags: false`

- Tag archive routes and sitemap entries do not exist, regardless of this flag
- Article Schema omits tag keywords; stored tags remain available for related-content matching
- TagsList never renders (regardless of optional config)

### `authors: false`

- Route `/blog/author/[slug]` returns 404
- Frontmatter `authors` becomes optional; resolved author profiles are omitted from article output
- Sitemap excludes author archive URLs
- JSON-LD / RSS omit author fields
- PostMetaRow and AuthorBox hide author

### `rss: false`

- `/blog/rss.xml` returns 404
- Sitemap and robots unchanged (still point at sitemap.xml)

## Frontmatter validation

`npm run validate:posts` reads config and calls `resolveFeatures`:

- `features.categories: true` → every post must reference one or more unique existing IDs through `categories`; singular `category` is rejected
- `features.authors: true` → every post must reference existing author IDs through `authors`
- When the feature is off, the field may be omitted

## Runtime access

`OpenBlogProvider` exposes `features: ResolvedFeatures` — use `useOpenBlog().features` in components.

`SiteRuntime.features` feeds SEO helpers (sitemap, JSON-LD, breadcrumbs).

## Minimal blog example

Posts + single-post reading only — no categories, tags, authors, or RSS:

```ts
features: {
  categories: false,
  tags: false,
  authors: false,
  rss: false,
},
```

Frontmatter can stay minimal: `title`, `description`, `slug`, `date`, etc.

## Optional components (`components.optional`)

Unlike `features`, `components.optional` only toggles post-page UI — not routes or validation.

Article composition uses `article.heroLayout: "split" | "stacked"` (default `split`) and `article.sharePlacement: "sidebar" | "hero"` (default `sidebar`). Sharing is still controlled separately by `components.optional.shareBar`; the article renders it once. Desktop navigation is a right sidebar; narrow screens place it before the reading content.

Featured images use the article's explicit `cover` as their single source across the article hero, featured collection, article cards, and social-image derivatives. A body image is never promoted to a cover. Missing covers produce no image shell or invented social image. The shared display frame is 1200:630 (about 1.91:1) with `object-contain`, preserving the whole artwork instead of cropping text or logos. Hero/featured images load eagerly, ordinary cards lazily; local images use Next's responsive image handling, while external images remain native images.

`npm run validate:posts` checks local covers inside `public/`, including existence, real dimensions, supported image format, corrupt files, path/symlink escape, 20 MiB source size, and 40-megapixel limits. It verifies conversion to a PNG no larger than 5 MiB. Small sources warn rather than pretending conversion creates detail. SVG text warns about server font dependencies: use outlined text or raster artwork for consistent brand typography. Local covers (including the demo SVG) are converted without changing the original into a static 1200×630 PNG at the article's public path plus `/og.png`, fitting the whole artwork with white padding when necessary. OG, Twitter, and article Schema share that derivative URL; only published articles with local covers generate it. Subdomain mode rewrites this public image path as well. External covers are never fetched by validation or conversion: their availability, dimensions, and social format remain explicitly unverified, and metadata does not invent their dimensions. No per-article OG YAML or generated-image registry is maintained. Actual social-platform crawling still requires deployment verification.

TOC and TLDR are enabled by default. TLDR is authored only in an optional `## TL;DR` Markdown section (also recognizing `## TLDR`), preserving lists, links, and other Markdown. Frontmatter `tldr` is rejected, not silently ignored, and no summary copy is stored in article/collection metadata. The single `components.optional.tldr` switch controls separate presentation: enabled moves the section into the summary block once, disabled retains it in the body. Missing content creates no shell and does not fall back to `excerpt`, `dek`, or `description`. A present section must be unique and non-empty. The alternate `AiSummary` component/config entry is removed.

An authored `## FAQ`, `## Frequently asked questions`, or `## 常见问题` section is rendered once through the shared FAQ component, with expanded answers. These sections remain in the article Markdown rather than being copied into new YAML fields. Published articles require one non-empty FAQ section; unfinished drafts may omit it. Questions use H3 headings or standalone bold question paragraphs ending in `?` or `？`; each needs a non-empty answer, and duplicate questions/sections fail validation. FAQPage Schema derives question and answer text from that same visible Markdown region, retaining answer order and source text without storing a second FAQ list. Invalid or absent FAQ content never produces invented Schema. Google discontinued FAQ rich results in 2026; this semantic output does not promise search features or rankings ([official update](https://developers.google.com/search/updates#june-2026)).

The command validator reuses the content library's frontmatter, body, author-reference, and category-reference validation before checking image assets; these rules are not independently implemented in the script. Dates must be real `YYYY-MM-DD` values, updates cannot precede publication, titles cannot be blank, and trimmed tags must be non-empty and unique. An opening H1 matching the article title is stripped; additional body H1 headings fail validation. Visible dates use UTC to preserve the authored calendar day across reader time zones. Local author avatars use the same file-boundary and image-integrity checks as cover assets; remote avatars remain unverified. Ordered author entities remain shared by article Schema and profile-page Schema, and RSS reads their current names. Drafts are defensively excluded from RSS/sitemap even when a caller passes them. JSON-LD safely escapes `<` so authored text cannot terminate its script element; XML text and URLs are escaped in feed/sitemap output.

Published Markdown references are checked offline by the content library and the existing `validate:posts` command. Missing local images/attachments, corrupt local images, paths or symlinks escaping `public/`, broken managed blog destinations (including unpublished/disabled/out-of-range routes), unsafe URL schemes, and invalid article anchors block validation. Browser-relative paths are resolved against the article URL, not the source-file folder. Inline/reference-style Markdown and TLDR/FAQ heading regions share the rendering parser and IDs; cross-article fragments use actual DOM IDs, while local fragments may use renderer aliases. Empty image alternative text and undefined explicit reference labels warn without blocking. Code examples are ignored; external URLs are not fetched; ordinary host-site page routes outside the blog base are left to the host application. In subdomain mode the blog owns the root route namespace. Checks load the same production environment as the build. Messages identify the article and body-relative line.

The article breadcrumb and its structured data share `Home → Blog → article`; Home uses the configured chrome home destination. Category navigation remains a separate badge. Blog index CollectionPage Schema includes only the actual featured/latest articles visible on that page, deduplicated by slug. Index and category collections share the detail page's canonical `#article` identity. Related articles use relevance matching; `components.optional.latestPosts` independently enables a newest-first collection (default `false`). Neither collection fabricates entries when other published articles are unavailable.

The shared Markdown renderer limits prose to 70ch, inherits theme colors, and preserves authored paragraphs, lists, headings, and quotations. Standalone images (including linked images) retain their natural proportions and do not upscale small sources; an authored image title such as `![alt](path "caption")` becomes a figure caption, separately from alt text. Mixed inline images stay inline. Native images load lazily; this display behavior does not generate resized image variants or `srcset`. Fenced code retains its language identifier, indentation, and escaping; code blocks and GFM tables use keyboard-focusable horizontal scroll areas rather than widening the page. Table headers retain column semantics and Markdown alignment. The same renderer serves article bodies, FAQ answers, and Markdown TLDR content.

Author profiles are maintained in `content/authors/{id}.json` (beside the configured blog folder). Their stable IDs and page slugs are independent of display names. The author byline, card, profile page, RSS, and structured data share the resolved records; unknown references fail validation. Biography assistance remains deferred. Categories use `content/categories/{id}.json` with required `id`, `slug`, `name`, reader-facing `intro`, and SEO `description`. Published category collections share this record across navigation, independent pages, canonical/OG metadata, CollectionPage Schema, and sitemap; empty or draft-only categories do not generate archive pages. Optional parent IDs form an acyclic hierarchy. Parent archives include published descendant posts once, even when both parent and child are directly assigned. Article `categories` is an ordered ID list; direct names populate badges, articleSection and RSS, while resolved ancestors populate parent pages and hierarchy breadcrumbs. The independent optional `articleType` populates UI and Schema genre without creating type archives.

These flags select OpenBlog implementations; they do not redefine the component concepts. For component responsibilities or new component construction, follow the linked Bricks contracts in the generated [Agent contract implementation map](./component-model.md).

For `xEmbed` authoring and fallback checks see [article media handoff](#article-media-handoff) and [AGENTS.md](../AGENTS.md#x-twitter-embeds).

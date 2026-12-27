# OpenBlog — Next.js Template

Use this guide inside a generated project or the monorepo template. See [Upgrades and locales](#upgrades-and-locales) and [Discovery and extensions](#discovery-and-extensions).

## Quick start

Use Node.js 22.13+ on the 22.x line and npm. A project created with the default CLI settings already has its dependencies. If you used `--no-install`, run `npm install` once and keep the resulting lockfile. For a new checkout run `npm ci` at the workspace root.

```bash
npm run dev
```

Open [http://localhost:3000/blog](http://localhost:3000/blog). Run `npm run --silent blog -- list` to locate the sample. Before deployment, set `SITE_URL`, run `npm run --silent doctor -- --release` and `npm run check`. The demo origin is rejected by the release diagnostic.

## Deploy modes

| Mode | Example public URL | Env |
|------|-------------------|-----|
| **subdirectory** | `yourproduct.com/blog/post` | `DEPLOY_MODE=subdirectory` |
| **subdomain** | `blog.yourproduct.com/post` | `DEPLOY_MODE=subdomain` |
| **standalone** | `openblog.ai/blog/post` | `DEPLOY_MODE=standalone` |

Copy `.env.example` to `.env.local` and set `SITE_URL`. New standalone projects inherit that origin for canonical URLs and site chrome (local fallback: `http://localhost:3000`). Explicit `site.url` overrides `SITE_URL`; optional `chrome.siteUrl`/`chrome.homeUrl` are only needed when the product home differs from the blog origin. Set deployment mode and blog base in config or environment; explicit config values take priority and also drive routing. Rebuild after changing deployment settings.

## Upgrades and locales

Run these npm scripts from the template workspace or the generated project with Node.js 20.19+ (20.x), 22.13+ (22.x) or 24+. Paths passed through the monorepo scripts are relative to `templates/next`.

- `npm run --silent doctor` prints resolved origins, article paths, feeds, covers and field diagnostics. Add `-- --release` to fail on demo or local origins. Run `npm run validate:posts` for the complete publication checks, including Markdown references.
- `npm run migrate -- --from legacy --dry-run --old-base /news` previews changes. Supply `--map ./mapping.json` for explicit IDs and independently written copy. Example mapping `{"authors":{"Staff":"team"},"categories":{"News":"updates"},"articles":{"my-post":{"dek":"Reader introduction","excerpt":"Card summary"}}}`. For multilingual input, wrap each map under its locale. Replace `--dry-run` with `--out ./review` to export only changed candidates without blocking issues into a new directory. Candidates reserialize YAML, so inspect comments and formatting in the diff. Source articles remain untouched. A nonzero status can indicate unresolved files even when other candidates were exported. Review the diff in Git, apply selected files, validate and build before publishing. Revert the reviewed commit to roll back.
- Leave `i18n` unset for flat content. To enable language builds, add `i18n: { locales: ["en", "zh"], prefixDefault: false }` in `openblog.config.ts` and place articles in `content/blog/en` and `content/blog/zh`. Keep shared profiles in `content/authors` and `content/categories`. Same slugs match automatically. Give differently named translations the same `translationKey`. Drafts and missing translations have no alternate links.
- `npm run build` produces one language, selected by `OPENBLOG_LOCALE` (default first). Route each public prefix to its own build, including its assets. For a combined site, run `npm run export:static -- ./out-v1`. This exports verified, prerendered HTML, public assets, social images, feeds and language-specific chunks to a new directory. Configure the host to serve directory indexes at clean URLs, with no trailing-slash redirect. Mount the blog under its configured path and retain the product homepage. Rebuild after edits. The last Next build in `.next` is for export only. Run a fresh normal build before `next start`.
- Set `redirects: { "/old/intro": "/blog/intro" }` for old URLs. Targets must be published article paths. Next serves permanent redirects. Static hosts must honor the emitted `_redirects` file or import its rules.
- For an embedded App Router mount, set `OPENBLOG_EMBEDDED=1` to keep the host header and footer. Preserve the provider and stylesheet. For a headless TypeScript server, import `createEditions` from `@openblog/content/local-md` in the local workspaces. `createEditions(config, projectRoot)` returns `editions` with `content` and `helpers` plus a catalog-level `languages(post)`. Call `catalog.invalidate()` after writes or pass `false` as the third argument for uncached development. These source workspaces require a TypeScript-aware build.

## Discovery and extensions

`npm run --silent blog -- --help` lists JSON commands. Run from the project root. Input paths are relative to the template workspace in the monorepo. Prefer absolute input paths.

| Command after `npm run --silent blog --` | Behavior |
| --- | --- |
| `list --drafts` | Inspect titles, dates and draft status. Omit the flag for published articles. |
| `search "start here"` | Match all normalized terms in a published article. Title and summary matches rank first. |
| `draft <file.md>` | Validate an explicitly marked draft. Add `--write` to create a new file without replacing anything. |
| `preview <slug>` | Return local reading HTML in JSON. Scripts and remote resources are blocked. This preview does not reproduce the site's interactive layout. |
| `audit` | Report all editions, collection membership, broken links and incoming Markdown links. `--strict` also fails on orphans. Automatic recommendations and menus do not count as editorial links. |

Select the language with `--locale zh`. Audit covers the full catalog. Keep private output local. Run `npm run validate:posts` before publishing.

Optional article fields, combined with the existing required frontmatter:

```yaml
featured: true
pin: 1
topics: [onboarding]
series: { id: first-steps, order: 1 }
related: [next-steps]
sites: [docs, learn]
```

Only one published feature is allowed per edition. Lower pin numbers come first on the blog index. Neighbors keep chronological order. Manual related slugs must be published locally and take priority over series, topics, categories and tags. Collection archives use `collections/topic/<id>`, `collections/series/<id>` and `collections/kind/<id>` below the configured blog base. Each series position must be unique.

- **Search**. `discovery.search` enables a public full-text `search.json` per edition, requested on focus. Set it to false to disable the endpoint. Set `discovery.maxSearchBytes` to a positive byte count to enforce a build budget. Search matches normalized substrings, including Chinese. `discovery.progress` controls the article reading bar.
- **Multiple sites**. Point `OPENBLOG_CONTENT_DIR` to a shared absolute blog directory with sibling profiles. Set `OPENBLOG_SITE_ID` and `SITE_URL` per build and choose separate output directories. Articles without `sites` are shared. Restricted articles need an exact matching site ID. The public asset folder is shared independently. Keep confidential material outside it. Use a separate checkout or sequential builds to avoid overwriting `.next`.
- **Custom content and video**. See [extensions.ts](./examples/extensions.ts). The `kind` selects a registered schema. Supply all declared string `fields`. Use `customFields` for alternative rendering. Supply captions and local media or HTTPS URLs. Remote captions require CORS support on the media and caption servers. Check remote availability and third-party permissions separately.
- **Host integration**. Edit `src/lib/article-slots.tsx` to provide rendered nodes for `beforeArticle`, `afterHeader`, `afterIntroduction`, `articleSidebar`, `afterArticle`, `afterRelatedPosts` and `customFields`. The included CTA dispatches a local event only when tracking is enabled. [analytics.ts](./examples/analytics.ts) shows how to connect a consent-approved analytics client and dispose the listener. No vendor requests are enabled by default.
- **Themes**. Merge the sample overrides into `theme`, then run `npm run theme:sync`. Colors and typography target `--ob-color-*` and `--ob-font-*`. Spacing accepts container and content widths, radius and space tokens.
- **Database**. On Node 22.13+ run `npm run example:sqlite` against the flat sample. [sqlite.mjs](./examples/sqlite.mjs) demonstrates an in-memory query. The synchronous headless adapter expects a locale-filtered snapshot of `slug` and `markdown` rows. It shares local taxonomy profiles and site filtering with file-backed articles. Use `invalidate()` after external writes. The Next template continues to use Markdown.

## Canonical URLs

No trailing slash: `https://openblog.ai/blog/how-i-built-openblog-open-source-blog-module`

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development |
| `npm run validate:posts` | Validate frontmatter, identities, categories, assets and published local links |
| `npm run build` | Validate content/assets, production SSG build, verify emitted Schema and social images |
| `npm run check` | Lint and complete production build checks |
| `npm run verify:output` | Verify existing build output against the same production environment and content |

## Content

Posts live in `content/blog/*.md`. Read the [content contract](../../AGENTS.md) and [feature behavior](../../docs/features.md).

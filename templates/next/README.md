# OpenBlog — Next.js Template

Official OpenBlog template. Demo URLs in this repo use **`openblog.ai`** as a placeholder domain (not a live site).

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000/blog](http://localhost:3000/blog).

## Deploy modes

| Mode | Example public URL | Env |
|------|-------------------|-----|
| **subdirectory** | `yourproduct.com/blog/post` | `DEPLOY_MODE=subdirectory` |
| **subdomain** | `blog.yourproduct.com/post` | `DEPLOY_MODE=subdomain` |
| **standalone** | `openblog.ai/blog/post` | `DEPLOY_MODE=standalone` |

Copy `.env.example` to `.env.local` and set `SITE_URL`. New standalone projects inherit that origin for canonical URLs and site chrome (local fallback: `http://localhost:3000`). Explicit `site.url` overrides `SITE_URL`; optional `chrome.siteUrl`/`chrome.homeUrl` are only needed when the product home differs from the blog origin. Set deployment mode and blog base in config or environment; explicit config values take priority and also drive routing. Rebuild after changing deployment settings.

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

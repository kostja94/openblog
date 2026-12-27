# Deploy routing (subdomain rewrites)

OpenBlog serves blog pages under the `/blog` App Router segment internally. In **subdomain** deploy mode, public URLs omit that prefix (`blog.yourproduct.com/post-slug` instead of `blog.yourproduct.com/blog/post-slug`). The Next.js proxy rewrites incoming requests to the internal `/blog/*` paths.

---

## What `proxy.ts` does

File: [`src/proxy.ts`](../src/proxy.ts)

When the resolved deployment mode is `subdomain`, the proxy rewrites public paths to internal routes. `next.config.ts` resolves the same config used by URL helpers and injects `OPENBLOG_DEPLOY_MODE` and `OPENBLOG_BLOG_BASE_PATH` at build time. Explicit `site.deployMode`/`site.blogBasePath` take priority over `DEPLOY_MODE`/`BLOG_BASE_PATH`; rebuild after changing these settings.

| Public request | Internal rewrite |
|----------------|------------------|
| `/` | `/blog` |
| `/{slug}` | `/blog/{slug}` |
| `/{slug}/og.png` | `/blog/{slug}/og.png` |
| `/category/{slug}` | `/blog/category/{slug}` |
| `/author/{slug}` | `/blog/author/{slug}` |
| `/sitemap.xml` | `/blog/sitemap.xml` |
| `/rss.xml` | `/blog/rss.xml` |
| `/search.json` | `/blog/search.json` when search is enabled |
| `/collections/{kind}/{id}` | `/blog/collections/{kind}/{id}` |

Social images, sitemap, enabled search and enabled RSS are handled before the static-extension check. Internal `/blog`, `/_next`, and `/api` segments pass through unchanged; the checks use segment boundaries, so article slugs such as `/blogging` and `/api-design` still work. Other file paths (e.g. `.ico`) pass through unchanged. When publishing at the domain root, reserve the exact slugs `api` and `blog` for these internal paths. Prefixed sites can still use them. Disabled RSS is not rewritten. Query strings are preserved.

The `config.matcher` limits which requests hit this logic (static assets and favicon are excluded).

---

## Other deploy modes and custom prefixes

With the default `/blog` base in `subdirectory` or `standalone` mode, the handler returns `NextResponse.next()` immediately.

If the configured public base is different, for example `/journal` or `/blog/journal`, matching public paths are rewritten to the internal `/blog` segment. Paths outside that base are untouched. An empty or `/` base publishes the blog at the root. Public-prefix matching precedes internal-path bypass so nested prefixes remain usable.

---

## Proxy compatibility

The Next.js 16 template uses `src/proxy.ts` and exports `proxy`. It runs on Node.js. For a host that already has a proxy, merge the rewrite rules and matcher into its existing entry point. Keep a single entry point.

When upgrading a Next.js 15 fork, rename `src/middleware.ts` and its named export after the framework upgrade. Remove explicit runtime settings from the proxy. Hosts staying on 15 should retain their middleware. For static exports, configure redirects and rewrites on the hosting platform.

See the [Next.js proxy reference](https://nextjs.org/docs/app/api-reference/file-conventions/proxy).

---

## Related docs

- Subdomain integration checklist: [`integrations/patterns/subdomain.md`](https://github.com/kostja94/openblog/blob/main/integrations/patterns/subdomain.md)
- Deploy modes overview: [README — Deployment modes](../README.md#deploy-modes)

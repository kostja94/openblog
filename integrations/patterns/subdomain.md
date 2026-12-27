# Subdomain (`blog.yourproduct.com`)

**When:** Blog is isolated on its own host but should feel like the same brand.

**Deploy mode:** `DEPLOY_MODE=subdomain`

## Steps

1. `openblog.config.ts`:
   ```typescript
   site: { url: "https://blog.yourproduct.com" },
   chrome: {
     siteUrl: "https://yourproduct.com",
     homeUrl: "https://yourproduct.com",
     logo: "https://cdn.yourproduct.com/logo.svg",
   },
   ```

2. `.env.local`:
   ```env
   SITE_URL=https://blog.yourproduct.com
   DEPLOY_MODE=subdomain
   ```

3. Public blog URLs become `https://blog.yourproduct.com/{slug}` (no `/blog` prefix).

4. Header logo links to **product home** (`homeUrl`), not blog index — readers can return to the main site.

5. Nav links to Product/Docs should use **absolute URLs** to `yourproduct.com` with `external: true`.

## Next.js proxy

The template uses `templates/next/src/proxy.ts` on Next.js 16. In subdomain mode it maps public paths such as `/{slug}` to `/blog/{slug}`. With the default subdirectory prefix it passes requests through. Merge these rules with any proxy already in the host.

→ **[templates/next/docs/DEPLOY-ROUTING.md](../../templates/next/docs/DEPLOY-ROUTING.md)**

Verify rewrites against your host setup (DNS, TLS, and any upstream reverse proxy).

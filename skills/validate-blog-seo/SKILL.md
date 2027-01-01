---
name: validate-blog-seo
description: Blog module SEO validation only — frontmatter, canonical URLs, internal links, build gates. Use before merge/deploy or when reviewing blog posts. NOT site-wide SEO audit.
---

# Validate Blog SEO

**Scope:** blog module SEO validation only (frontmatter, canonical, build) — **NOT** site-wide SEO audit. For GEO, keyword research, or content strategy use **[marketing-skills](https://github.com/kostja94/marketing-skills)**.

## Pre-publish checklist

- [ ] `description` is 80–320 characters
- [ ] `slug` is kebab-case and matches filename
- [ ] `draft: false` for publish-ready posts
- [ ] Canonical URL has **no trailing slash**
- [ ] `npm run --silent blog -- audit` reports no broken links. Review orphan articles for relevant editorial links. Use `--strict` only when every post must have an incoming Markdown link.
- [ ] Check published series order, custom fields, visible FAQ, translated links and per-site search output. Confirm private drafts and other sites are absent.
- [ ] Internal links resolve to existing slugs
- [ ] Title is unique among published posts
- [ ] `npm run validate:posts` passes
- [ ] `npm run build` succeeds

- [ ] For articles with media, follow the [article media handoff](https://github.com/kostja94/openblog/blob/main/docs/features.md#article-media-handoff). Compare each requested placement and the following paragraph with the rendered edition. Treat remote availability, caption playback and blocked embeds as separate checks. Report any untested state. Check the figure against the original at narrow width. For X, verify the post ID, adjacent text and source link with the widget unavailable. Report untested states separately from confirmed failures.

## Canonical format

Read `npm run --silent doctor` for the resolved site origin and article URLs. Check `siteHelpers.absoluteUrl(siteHelpers.postPath(slug))` for each edition, including custom paths and subdomains.

## Commands

Run from the repo root:

```bash
npm run validate:posts
npm run build
```

## Out of scope

- Site-wide SEO (homepage, product pages, llms.txt, GSC)
- Keyword research, content optimization, or GEO strategy → **[marketing-skills](https://github.com/kostja94/marketing-skills)**
- Marketing landing pages or non-blog routes

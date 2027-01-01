---
name: create-post
description: Add an OpenBlog Markdown post with valid frontmatter and structure when the user provides body or brief. Use when drafting or adding a blog article — not autonomous content generation.
---

# Create Post

**Guardrail:** The user provides the article body, outline, or brief. This skill ensures valid frontmatter, filename/slug alignment, and Markdown structure — it is **not** an autonomous article factory.

For content strategy, keyword targeting, GEO, or post optimization → use **marketing-skills**.

For an existing draft file, run `npm run --silent blog -- draft <absolute-path> --locale <tag>` first. Append `--write` only when adding the draft is authorized. Inspect `npm run --silent blog -- preview <slug> --locale <tag>` locally. Preview HTML may contain unpublished content. Never put it in public assets. Check `sites`, `topics`, series position and related slugs in the selected edition before publishing. Omit `--locale` for the default language.

## Steps

1. Read `AGENTS.md` and inspect the configured content root for the active site and locale.
2. Confirm the user supplied content or a clear brief; do not invent long-form copy without input.
3. Choose a unique kebab-case `slug` matching the filename.
4. Write frontmatter that passes `postFrontmatterSchema`; follow the article copy responsibilities in `AGENTS.md` instead of substituting fields for one another. Select existing author IDs from `content/authors/` and an ordered, unique `categories` ID list from `content/categories/`. Ancestors are derived; do not repeat them merely to populate parent archives. Optional `articleType` follows the independent values defined in `AGENTS.md`, not a layout name. Do not derive identities, category URLs, or credentials from display names. Tags are non-link labels, not archive-page destinations.

   Before writing the body, match each intended media placement to the installed renderer using the [article media handoff](https://github.com/kostja94/openblog/blob/main/docs/features.md#article-media-handoff). Keep the source and any necessary accessible alternative. Return unsupported placements to the author when a static substitute would change the task. For a figure, distinguish alt text from the visible caption and supply the original when labels need enlargement. For X, choose inline attribution or an isolated status paragraph. Preserve the observation outside the embed.

5. Write Markdown body with:
   - One `#` title (optional; stripped if duplicate of frontmatter title)
   - `##` sections for structure
   - Internal links from the selected edition’s `postPath(slug)` helper
6. Run `npm run validate:posts` from the project root.

Resolve `content.options.dir` from the template workspace (generated project root for standalone). Append the locale when i18n is enabled, then `{slug}.md`. Confirm the target site and sharing scope.

## Frontmatter template

```yaml
---
title: ""
description: ""
dek: ""
excerpt: ""
slug: ""
date: "YYYY-MM-DD"
authors: ["existing-author-id"] # select actual IDs from content/authors/
categories: ["existing-category-id"] # select actual IDs from content/categories/
tags: []
draft: false
---
```

## Related skills

- **Pre-publish SEO checks?** `validate-blog-seo`
- **Ready to merge?** `publish`

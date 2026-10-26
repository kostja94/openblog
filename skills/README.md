# OpenBlog Agent Skills

Agent skills for **[OpenBlog](https://github.com/kostja94/openblog)** — Git-based blog CMS module for product sites.

## Quick install

```bash
# Recommended — entry + primary workflows
npx skills add kostja94/openblog --skill blog-cms integrate-product-site setup-blog-module

# Entry skill only
npx skills add kostja94/openblog --skill blog-cms

# All skills
npx skills add kostja94/openblog --skill '*'

# List available
npx skills add kostja94/openblog --list
```

Works with Cursor, Claude Code, Codex, Windsurf, and [70+ agents](https://github.com/vercel-labs/skills#supported-agents) via the [skills CLI](https://github.com/vercel-labs/skills).

## Skills

| Skill | Role |
|-------|------|
| **[blog-cms](./blog-cms/SKILL.md)** | **Entry** — route integrate vs scaffold |
| [integrate-product-site](./integrate-product-site/SKILL.md) | **Primary** — mount `/blog` on existing product site |
| [setup-blog-module](./setup-blog-module/SKILL.md) | **Primary** — greenfield `create-openblog` |
| [create-post](./create-post/SKILL.md) | Optional — add post when user provides content |
| [validate-blog-seo](./validate-blog-seo/SKILL.md) | Optional — blog-path SEO validation |
| [publish](./publish/SKILL.md) | Optional — merge/deploy checklist |
| [audit-seo](./audit-seo/SKILL.md) | Legacy → `validate-blog-seo` |

## Pair with marketing-skills

OpenBlog covers **blog module SEO primitives**. Site-wide SEO, GEO, and keyword strategy: **[marketing-skills](https://github.com/kostja94/marketing-skills)**.

## Pair with Bricks

OpenBlog provides the runnable blog components. For the reusable responsibility, states, variants, and construction guidance of a named interface component, use **[Bricks `component-builder`](https://github.com/kostja94/bricks/tree/main/skills/component-builder)**. Reuse target-project components before creating new ones.

## Spec

Skills follow the [Agent Skills specification](https://agentskills.io/specification): `skill-name/SKILL.md` with YAML `name` + `description` frontmatter. Discovered from repo `skills/` by `npx skills add`.

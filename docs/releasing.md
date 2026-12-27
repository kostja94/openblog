---
title: OpenBlog release preparation
description: 0.6.0 changes, version ownership, installation tests and distribution boundaries.
type: guide
date: 2026-08-29
updated: 2026-12-28
---

# Release preparation

## 0.6.0 changes

The release target is the version in the [root manifest](../package.json). Repository changes and local archives do not establish npm availability. This revision consolidates the earlier 0.2 application and 0.3 library versions into a single version line.

| Area | Changes and upgrade checks |
| --- | --- |
| Installation | The compiled CLI bundles an allowlisted scaffold with four local workspaces. Use Node.js 22.13+ on the 22.x line for the complete rehearsal. |
| Existing content | Run `npm run --silent doctor` and a migration dry run before changing old author, category or summary fields. Review each candidate and preserve existing URLs. |
| Internationalization | Flat content remains supported. Language builds use locale folders and optional translation keys. Verify redirects and alternate URLs before switching traffic. |
| Publishing | Search, typed collections, series, scoped content and local previews are available. Public indexing includes every published article without a site restriction. Review sharing before adding another site. |
| Integrations | Database adapters, analytics and video fields are optional. See [site operations](../templates/next/README.md#discovery-and-extensions). |

## Version ownership

Only `create-openblog` is distributable. The repository root, template, components, content, core and themes remain private. Their versions and local dependency pins must match the CLI. Run `npm run version:sync -- X.Y.Z` with a numeric target when preparing a new version. This changes manifests and matching lock records only. Review the diff and update these notes. Use npm to regenerate external dependency changes in a clean checkout without `node_modules`. Keep platform packages for Linux and Windows. Pin Next.js, React and React DOM together in the root development dependencies and template dependencies so shared components resolve the same runtime.

## Rehearse without publishing

From a fresh checkout of the exact revision under review:

```bash
npm ci --include=optional
npm run release:check
npm run create-openblog -- --version
npm run check:full
npm run example:sqlite
```

| Check | What a pass means |
| --- | --- |
| `release:check` | Seven manifests, workspace links, dependency integrity, private flags, CLI packaging and relative documentation links agree. |
| `test:editor` | A draft can be inspected locally, concurrent imports cannot overwrite it, and other sites stay out of migration output. |
| `test:static` | Language builds contain the expected search results, collections, feeds, assets and alternate links. |
| `check` | Tests, contract checks, lint, content validation, production build and emitted metadata checks succeed. |
| `test:pack` | A clean staged pack installs offline. The CLI version, private packages, instructions and license are present under a Unicode path. Unlisted files stay out. |
| `test:scaffold` | The real workspace tarball installs in an isolated consumer. Both packaging tests compare the installed file list with the allowlist and the archive checksum with the consumer lockfile. Its CLI creates a sibling project, installs dependencies, reinstalls from its lockfile and serves standalone, subdomain and reduced-feature builds over loopback. |

`check:full` runs the first six checks. The optional SQLite example uses Node's built-in SQLite API. Allow network access for dependency installation. Push a reviewed `candidate/**` branch to run CI on Windows and Linux. The workflow compares the staged and workspace archives on each runner, records the commit, version and SHA-512 in the job summaries, and compares the sorted installed paths and file digests across platforms. Each platform must produce the same archive twice. The compressed bytes can vary across systems. For push runs, CI retains the verified Ubuntu archive and its checksum for 14 days. Download the artifact for the exact commit after all jobs pass. Use that archive for both GitHub and npm and verify its SHA-512 before distribution. Use the exact Node.js and bundled npm versions from the [CI workflow](../.github/workflows/ci.yml) to reproduce an archive. Different npm releases can produce different tarball bytes. No job publishes packages. ESLint 10 runs the Next.js, React Hooks and TypeScript checks. Biome checks JSX and accessibility. Leave `OPENBLOG_SMOKE_PREVIEW` unset for automatic fixture cleanup.

## Review before distribution

1. Review the diff, [integration guide](../INTEGRATION.md), [CLI instructions](../packages/create-openblog/README.md) and generated README.
2. Inspect the tarball file list, version, license and integrity from the exact revision intended for release. Exclude local settings, private content, logs and credentials.
3. Record the revision, runtime versions tested and platform gaps. Check the public registry immediately before publishing. A missing record does not guarantee a name is available. Verify the authorized npm account, publisher access and second factor separately. For a published package name, check its owners and confirm the target version is unused. Before creating a release tag, verify that the reviewed commit matches both CI summaries. Recheck the exact archive against the Ubuntu SHA-512 and stop on any difference.
4. Stop here for a rehearsal. Publication, visibility changes, pushes, tags and hosted releases are separate actions.

## Recovery

If a check fails, fix the source or lockfile and rerun the rehearsal in a new directory. For an existing site, restore its last working commit and lockfile and rebuild. Restore content from the reviewed pre-migration commit if necessary.

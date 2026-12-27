# create-openblog

Scaffold a new [OpenBlog](https://github.com/kostja94/openblog) site from the official Next.js template.

## Try this revision

Use Node.js 22.13+ on the 22.x line and npm. The package manifest lists all supported Node releases. These commands run the local source and work before an npm release.

```bash
# From a checkout of OpenBlog
npm ci
npm run create-openblog -- --version
npm run create-openblog -- ../my-blog
cd ../my-blog
npm run dev
```

For an existing host, run `npm run create-openblog -- integrate ../host` from the repository root. This prints a read-only integration plan.

## Options

| Flag | Description |
|------|-------------|
| `-v`, `--version` | Print the installed CLI version and exit |
| `--dir <name>` | Project folder (default: first arg or `my-openblog`) |
| `--preset <preset>` | Theme preset (default: `vercel-geist`) |
| `--no-install` | Skip `npm install` |

## What it creates

- Next.js app from `templates/next/`
- Local `@openblog/*` packages under `packages/` (core, content, components, themes)
- Generated `openblog.config.ts` with site name, theme preset, and `features` block
- Sample post at `content/blog/hello-world.md`
- Local `AGENTS.md` content contract (derived from the maintained root contract, with Next.js instructions preserved) and `FEATURES.md` reference
- The upstream MIT license in `OPENBLOG-LICENSE`

## Verify the result

The application root contains `src/`, `content/`, `packages/` and `openblog.config.ts`. Run `npm install` only if you skipped installation. Keep the generated lockfile, then use `npm ci` for repeatable reinstalls. Run `npm run check` and open `http://localhost:3000/blog` with the dev server running.

For a local tarball, install the archive in an empty tools directory and run the installed CLI:

```bash
npm install --offline ./create-openblog-X.Y.Z.tgz
npm exec --offline -- create-openblog --version
npm exec --offline -- create-openblog ../my-blog --no-install
```

Replace the version placeholder with the archive version. Installing the CLI from the archive works offline. Run `npm install` in the new site with registry access or a populated cache.

## Maintainers

`prepack` compiles the CLI and copies the template, private workspace sources, license and instructions into `scaffold/`. Update `src/scaffold-files.ts` when adding runtime files. Run `npm run test:pack` for the offline packaging test and `npm run test:scaffold` for the full install and HTTP checks. See the [release guide](https://github.com/kostja94/openblog/blob/main/docs/releasing.md).

export function generateHelloWorldPost(siteName: string): string {
  const slug = "hello-world";
  const today = new Date().toISOString().slice(0, 10);

  return `---
title: ${JSON.stringify("Hello, " + siteName)}
description: "Welcome to your new OpenBlog site. Edit this post in content/blog/hello-world.md, add more Markdown files, and run npm run dev to preview locally."
dek: "Your first article lives in Git, alongside your blog's configuration and design."
excerpt: "A first look at your Git-backed blog and the files that make it yours."
slug: "${slug}"
date: "${today}"
updated: "${today}"
authors: ["site"]
categories: ["getting-started"]
tags: ["openblog", "hello-world"]
draft: false
cover: "/images/openblog-cover.svg"
---

# Hello, ${siteName}

Your OpenBlog site is ready.

## TL;DR

- Write articles as Markdown files under \`content/blog/\`.
- Configure your site in \`openblog.config.ts\`.
- Validate and build before deploying.

## Next steps

1. Edit \`openblog.config.ts\` — site name, theme preset, and optional features.
2. Add posts under \`content/blog/*.md\`.
3. Run \`npm run validate:posts\` before merge/deploy.

Happy writing.

## FAQ

### Where do articles live?

Articles are Markdown files under \`content/blog/\` in this project.

### How do I check an article before publishing?

Run \`npm run validate:posts\` and \`npm run build\` before deploying.
`;
}

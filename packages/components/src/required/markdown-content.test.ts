import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { OpenBlogConfig } from "@openblog/core";
import { OpenBlogProvider } from "../provider";
import { MarkdownContent } from "./markdown-content";

const config: OpenBlogConfig = {
  site: { name: "Test", description: "Rendering tests", locale: "en-US" },
  theme: "minimal", content: { adapter: "local-md", options: { dir: "content/blog" } },
};
function render(content: string) {
  return renderToStaticMarkup(createElement(OpenBlogProvider, { config,
    children: createElement(MarkdownContent, { content }),
  }));
}

describe("rich Markdown rendering", () => {
  it("preserves the source, inline citation and following prose across the X embed option", () => {
    const url = "https://x.com/openblog/status/1234567890";
    const body = ["Release context.", url, "## Limitations", "First qualification.", "See [the source](" + url + ") for details."].join("\n\n");
    const plain = render(body);
    const enhanced = renderToStaticMarkup(createElement(OpenBlogProvider, {
      config: { ...config, components: { optional: { xEmbed: true } } },
      children: createElement(MarkdownContent, { content: body }),
    }));
    expect(plain).not.toContain("twitter-tweet");
    expect(plain).toContain(url);
    expect(enhanced.match(/twitter-tweet/g)).toHaveLength(1);
    expect(enhanced).toContain("<noscript>");
    expect(enhanced).toContain("View post on X");
    for (const html of [plain, enhanced]) {
      expect(html).toMatch(/Release context\.[\s\S]+status\/1234567890[\s\S]+<h2[^>]*>Limitations[\s\S]+First qualification\.[\s\S]+the source<\/a> for details\./);
    }
  });
  it("keeps authored prose, nested lists and heading levels rather than changing content form", () => {
    const html = render("A complete opening paragraph.\n\n#### Detail\n\n1. First step\n   - Nested evidence\n2. Second step\n\n> An authored quotation.\n\n---");
    expect(html).toContain("A complete opening paragraph.");
    expect(html).toContain("<h4");
    expect(html).toContain("<ol");
    expect(html).toContain("<ul");
    expect(html).toContain("<blockquote");
    expect(html).toContain("<hr");
  });
  it("renders standalone and linked images as figures with authored captions and preserved alt text", () => {
    const html = render('![A useful diagram](/diagram.svg "Authored caption")\n\n[![Linked image](/small.png)](/destination)');
    expect(html.match(/<figure\b/g)).toHaveLength(2);
    expect(html).toContain('<figcaption');
    expect(html).toContain('Authored caption</figcaption>');
    expect(html).toContain('alt="A useful diagram"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
    expect(html).toContain('href="/destination"');
    expect(html).not.toContain('<p><figure');
    expect(html).not.toContain('object-cover');
  });
  it("keeps mixed inline image content in a paragraph and never invents captions from alt text", () => {
    const html = render('Before ![inline label](/small.png) after.');
    expect(html).toContain("Before ");
    expect(html).toContain(" after.");
    expect(html).not.toContain("<figure");
    expect(html).not.toContain("<figcaption");
  });
  it("preserves fenced code language, indentation and escaping in a keyboard-scrollable block", () => {
    const html = render('Inline `value`.\n\n```typescript\n  const value = "<script>";\n```');
    expect(html).toContain('language-typescript');
    expect(html).toContain('  const value = &quot;&lt;script&gt;&quot;;');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Code block"');
    expect(html).toContain('overflow-x-auto');
    expect(html).not.toContain('<script>');
  });
  it("keeps semantic table headers, alignment and links in a separately scrollable region", () => {
    const html = render('| Name | Value |\n| :--- | ---: |\n| [Source](/source) | 42 |');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Scrollable table"');
    expect(html).toContain('<table');
    expect(html).toContain('scope="col"');
    expect(html).toContain('text-align:right');
    expect(html).toContain('href="/source"');
  });
  it("does not execute raw HTML or unsafe links", () => {
    const html = render('<script>alert(1)</script>\n\n[unsafe](javascript:alert%281%29)');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('href="javascript:');
  });
});

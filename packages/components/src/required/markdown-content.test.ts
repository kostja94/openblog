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
function render(content: string, xEmbed = false) {
  return renderToStaticMarkup(createElement(OpenBlogProvider, {
    config: { ...config, components: { optional: { xEmbed } } },
    children: createElement(MarkdownContent, { content }),
  }));
}

describe("rich Markdown rendering", () => {
  it("preserves the source, inline citation and following prose across the X embed option", () => {
    const url = "https://x.com/openblog/status/1234567890";
    const body = ["Release context.", url, "## Limitations", "First qualification.", "See [the source](" + url + ") for details."].join("\n\n");
    const plain = render(body);
    const enhanced = render(body, true);
    expect(plain).not.toContain("data-x-state");
    expect(plain).toContain(url);
    expect(enhanced.match(/data-x-state/g)).toHaveLength(1);
    expect(enhanced).toContain('data-x-state="loading"');
    expect(enhanced).toContain("View post on X");
    for (const html of [plain, enhanced]) {
      expect(html).toMatch(/Release context\.[\s\S]+status\/1234567890[\s\S]+<h2[^>]*>Limitations[\s\S]+First qualification\.[\s\S]+the source<\/a> for details\./);
    }
  });
  it.each([false, true])("keeps linked figures, consecutive posts and the full passage in order (X enabled: %s)", (enabled) => {
    const body = [
      "分组依据。",
      '[![Review groups](/small.png "By task")](/full.png)',
      "https://x.com/first/status/111?ref=post",
      "https://twitter.com/second/status/222",
      "Only invited accounts.",
      "Compare [the clarification](https://x.com/third/status/333) first.",
      "## 限制",
      "Read [details](/details) before applying.",
    ].join("\n\n");
    const html = render(body, enabled);
    expect(html.match(/data-x-state/g) ?? []).toHaveLength(enabled ? 2 : 0);
    expect(html.match(/<figure\b/g)).toHaveLength(1);
    const blocks = html.match(/data-x-state="loading"[\s\S]*?<\/a>/g) ?? [];
    if (enabled) {
      expect(blocks).toHaveLength(2);
      expect(blocks[0]).toContain('href="https://twitter.com/first/status/111"');
      expect(blocks[1]).toContain('href="https://twitter.com/second/status/222"');
      expect(html.match(/View post on X/g)).toHaveLength(2);
    }
    const passage = html.replace(/<p\b[^>]*>/g, "<p>");
    const figure = passage.match(/<figure\b[\s\S]*?<\/figure>/)?.[0];
    expect(figure).toContain('alt="Review groups"');
    expect(figure).toMatch(/href="\/full.png"[\s\S]*src="\/small.png"[\s\S]*By task<\/figcaption>/);
    for (const fragment of ["分组依据。", "Only invited accounts.", "the clarification</a>", "限制</h2>", "before applying."]) {
      expect(passage.split(fragment)).toHaveLength(2);
    }
    let offset = 0;
    for (const part of [
      "分组依据。", "<figure", "</figure>", "first/status/111", "second/status/222",
      "<p>Only invited accounts.</p>", "<p>Compare ", 'href="https://x.com/third/status/333"',
      "the clarification</a> first.</p>", "<h2", "限制</h2>", 'href="/details"', "before applying.",
    ]) {
      const position = passage.indexOf(part, offset);
      expect(position, part).toBeGreaterThanOrEqual(offset);
      offset = position + part.length;
    }
  });

  it.each([false, true])("keeps a quoted source distinct from replies and a later update (X enabled: %s)", (enabled) => {
    const citation = "https://x.com/team/status/101";
    const body = [
      "See [announcement](" + citation + ").",
      "> Existing quotation.",
      "[![Preview](/small.webp)](/original.png)",
      "https://x.com/team/status/102?ref_src=embed",
      "https://x.com/team/status/103",
      "Review [the same source](" + citation + ").",
      "Update follows.",
      "https://x.com/team/status/104",
    ].join("\n\n");
    const html = render(body, enabled);
    expect(html.split('href="' + citation + '"')).toHaveLength(3);
    expect(html).toContain("Existing quotation.");
    expect(html).toMatch(/href="\/original\.png"[\s\S]*?src="\/small\.webp"/);
    expect(html.match(/data-x-state/g) ?? []).toHaveLength(enabled ? 3 : 0);
    const order = [...html.matchAll(/href="https:\/\/(?:x|twitter)\.com\/team\/status\/(\d+)/g)];
    expect(order.map((match) => match[1])).toEqual(["101", "102", "103", "101", "104"]);
    expect(html).toMatch(/the same source<\/a>[\s\S]*Update follows\.[\s\S]*status\/104/);
  });

  it("keeps code examples and unrelated hosts out of X embeds", () => {
    const html = render("`https://x.com/example/status/123`\n\nhttps://x.com.example.org/u/status/234\n\nAfter.", true);
    expect(html).not.toContain("data-x-state");
    expect(html).toContain("<code");
    expect(html).toContain("x.com.example.org/u/status/234");
    expect(html).toContain(">After.</p>");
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
    expect(html.match(/aria-haspopup="dialog"/g)).toHaveLength(1);
    expect(html).toContain('href="/diagram.svg"');
    expect(html).not.toContain('href="/small.png"');
    expect(html).toContain('<dialog');
    expect(html).toContain('aria-label="A useful diagram"');
    expect(html).not.toContain('<p><figure');
    expect(html).not.toContain('object-cover');
  });
  it("keeps linked images navigable even when the destination is a status", () => {
    const html = render('[![Demo](/screen.png "Before")](https://x.com/author/status/123)', true);
    expect(html).toContain('href="https://x.com/author/status/123"');
    expect(html).toContain('src="/screen.png"');
    expect(html).toContain("Before</figcaption>");
    expect(html).not.toContain("data-x-state");
    expect(html).not.toContain("<dialog");
  });

  it("does not turn an unsafe image URL into a viewer destination", () => {
    const html = render("![demo](javascript:alert)");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<dialog");
  });

  it("keeps mixed inline image content in a paragraph and never invents captions from alt text", () => {
    const html = render('Before ![inline label](/small.png) after.');
    expect(html).toContain("Before ");
    expect(html).toContain(" after.");
    expect(html).not.toContain("<figure");
    expect(html).not.toContain("<dialog");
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

import { describe, expect, it } from "vitest";
import { extractArticleFaq, validateArticleContent, extractArticleSections, extractToc } from "./article";
import { extractTldrFromContent, stripDuplicateH1 } from "./index";

describe("article Markdown", () => {
  it("rejects empty or duplicate Markdown TLDR sections while leaving omission valid", () => {
    expect(validateArticleContent("Body without a summary.", false)).toEqual([]);
    expect(validateArticleContent("## TL;DR\n\n## Body\n\nText.", false).join(" ")).toContain("TL;DR section cannot be empty");
    expect(validateArticleContent("## TL;DR\n\n- One\n\n## TLDR\n\n- Two", false).join(" ")).toContain("one Markdown TL;DR");
    expect(validateArticleContent("## TL;DR\n\n- One\n- Two\n\n## Body\n\nText.", false)).toEqual([]);
  });
  it("extracts authored H3 and bold FAQ questions with full answers and document reference context", () => {
    const content = '## Body\n\n[guide]: /guide\n\n## FAQ\n\n### How do I start?\n\nRead the [guide][guide].\n\n- First step\n- Second step\n\n**Can I use `Markdown`?**\n\nYes, with **authored content**.\n\n## After\n\nNot an answer.';
    expect(extractArticleFaq(content)).toEqual({ present: true, errors: [], items: [
      { question: "How do I start?", answer: "Read the guide.\n\nFirst step\nSecond step" },
      { question: "Can I use Markdown?", answer: "Yes, with authored content." },
    ] });
  });
  it("rejects empty, duplicate or unanswered FAQ content without inventing answers", () => {
    for (const content of ["## FAQ", "## FAQ\n\n### Question?", "## FAQ\n\n### Same?\n\nOne.\n\n### Same?\n\nTwo.", "## FAQ\n\n### A?\n\nAnswer.\n\n## FAQ\n\n### B?\n\nAnswer."]) {
      expect(extractArticleFaq(content).errors.length).toBeGreaterThan(0);
    }
    expect(validateArticleContent("Body.")).toContain("Published articles require an authored FAQ section");
    expect(validateArticleContent("Draft body.", false)).toEqual([]);
    expect(validateArticleContent("# Another H1\n\nBody.", false).join(" ")).toContain("H1");
  });
  it("retains Markdown hard breaks instead of joining FAQ answer words", () => {
    expect(extractArticleFaq("## FAQ\n\n### What is the name?\n\nOpen  \nBlog.").items[0]?.answer).toBe("Open\nBlog.");
  });
  it("uses the renderer's GFM syntax for heading text", () => {
    expect(extractToc("## foo~~bar~~baz")[0]).toEqual({ id: "foobarbaz", title: "foobarbaz", level: 2 });
  });

  it("namespaces each display region to keep anchors unique", () => {
    const content = "### Installation\n\n## Article FAQ";
    const ids = ["content-", "faq-", "summary-"].flatMap((prefix) => extractToc(content, prefix).map((item) => item.id));
    expect(new Set([...ids, "article-faq"]).size).toBe(ids.length + 1);
  });

  it("does not infer a summary from a fenced example through the adapter's helper", () => {
    expect(extractTldrFromContent("```md\n## TL;DR\nExample only.\n```" )).toBeNull();
  });

  it("strips a duplicate opening title even after leading blank lines", () => {
    expect(stripDuplicateH1("\n\n# My title\n\nBody.", "My title")).toBe("Body.");
  });
  it("ignores fenced code and preserves Unicode, inline formatting and unique anchors", () => {
    expect(extractToc("## 中文 **标题**\n## 中文 标题\n## 中文 标题-1\n```md\n## Not a heading\n```\n### Use `code` and [links](/blog)"))
      .toEqual([
        { id: "中文-标题", title: "中文 标题", level: 2 },
        { id: "中文-标题-1", title: "中文 标题", level: 2 },
        { id: "中文-标题-1-1", title: "中文 标题-1", level: 2 },
        { id: "use-code-and-links", title: "Use code and links", level: 3 },
      ]);
  });

  it("moves authored sections once, retaining their rich Markdown and the rest of the article", () => {
    const source = "## TL;DR\n\n- One\n- Two\n\n## Body\n\nParagraph.\n\n## Frequently asked questions\n\n**Question?**\n\nA [link](/).\n\n## After\n\nKeep me.";
    const result = extractArticleSections(source, true);
    expect(result.tldr).toBe("- One\n- Two");
    expect(result.faq).toEqual({ title: "Frequently asked questions", content: "**Question?**\n\nA [link](/)." });
    expect(result.body).toBe("## Body\n\nParagraph.\n\n## After\n\nKeep me.");
  });

  it("retains TLDR in the body when its separate display is disabled", () => {
    const content = "## TL;DR\n\nSummary.\n\n## Main\n\nText.";
    expect(extractArticleSections(content, false)).toMatchObject({ body: content, tldr: undefined, faq: undefined });
  });

  it("does not treat examples inside code as extractable sections", () => {
    const content = "```md\n## FAQ\nA sample\n```\n\n## Main\n\nReal content.";
    expect(extractArticleSections(content, true).body).toBe(content);
  });

  it("maps original anchors across body, FAQ and summary, including duplicate headings", () => {
    const source = "## TL;DR\n\n[Read](#body)\n\n### Installation\n\nSummary.\n\n## Body\n\n### Installation\n\n[FAQ](#faq)\n\n## FAQ\n\n### Installation\n\n[Back](#body)";
    expect(extractArticleSections(source, true).links).toEqual({
      "tl-dr": "article-summary", installation: "summary-installation", body: "content-body",
      "installation-1": "content-installation", faq: "article-faq", "installation-2": "faq-installation",
    });
  });

  it("shares link and image definitions with every extracted region", () => {
    const result = extractArticleSections('## Body\n\n[guide]: /guide "Guide"\n\n## TL;DR\n\n[Read][guide]\n\n## FAQ\n\n![Image][photo]\n\n[photo]: /photo.png', true);
    for (const region of [result.body, result.tldr!, result.faq!.content]) {
      expect(region).toContain('[guide]: </guide> "Guide"');
      expect(region).toContain('[photo]: </photo.png>');
    }
  });
});

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";

type MarkdownNode = {
  type: string;
  depth?: number;
  value?: string;
  alt?: string | null;
  identifier?: string;
  label?: string | null;
  url?: string;
  title?: string | null;
  children?: MarkdownNode[];
  data?: { hProperties?: Record<string, unknown> };
  position?: { start: { line: number; offset?: number }; end: { offset?: number } };
};

const parser = unified().use(remarkParse).use(remarkGfm);

/** Parse references with the same Markdown grammar used by the rendered article. */
export function extractMarkdownReferences(content: string) {
  const tree = parser.parse(content) as MarkdownNode;
  const definitions = new Map<string, string>();
  const references: { kind: "image" | "link"; url: string; alt?: string; line: number }[] = [];
  const warnings: string[] = [];
  const key = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
  function collect(node: MarkdownNode) {
    if (node.type === "definition" && node.identifier && node.url !== undefined && !definitions.has(key(node.identifier))) definitions.set(key(node.identifier), node.url);
    node.children?.forEach(collect);
  }
  collect(tree);
  function visit(node: MarkdownNode) {
    const line = node.position?.start.line ?? 1;
    if (node.type === "image" || node.type === "link" || node.type === "imageReference" || node.type === "linkReference") {
      const image = node.type === "image" || node.type === "imageReference";
      const url = node.url ?? (node.identifier ? definitions.get(key(node.identifier)) : undefined);
      if (url !== undefined) references.push({ kind: image ? "image" : "link", url, ...(image ? { alt: node.alt ?? "" } : {}), line });
      if (image && !node.alt?.trim()) warnings.push(`line ${line}: image has no alternative text`);
    }
    // Undefined explicit references are literal text in CommonMark, so only warn.
    if (node.type === "text" && node.value) {
      for (const match of node.value.matchAll(/!?\[([^\]\n]+)\]\[([^\]\n]*)\]/g)) {
        if (!definitions.has(key(match[2] || match[1]!))) warnings.push(`line ${line}: undefined Markdown reference ${match[0]}`);
      }
    }
    node.children?.forEach(visit);
  }
  visit(tree);
  return { references, warnings };
}

function textOf(node: MarkdownNode): string {
  return node.value ?? node.alt ?? node.children?.map(textOf).join("") ?? "";
}

export function slugifyHeading(value: string): string {
  return value.toLowerCase().normalize("NFKC")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "section";
}

function assignHeadingIds(tree: MarkdownNode, prefix = "", onHeading?: (node: MarkdownNode, id: string) => void) {
  const used = new Set<string>();
  const items: { id: string; title: string; level: number }[] = [];
  function visit(node: MarkdownNode) {
    if (node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
      const title = textOf(node);
      const base = `${prefix}${slugifyHeading(title)}`;
      let id = base;
      let suffix = 1;
      while (used.has(id)) id = `${base}-${suffix++}`;
      used.add(id);
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
      items.push({ id, title, level: node.depth });
      onHeading?.(node, id);
    }
    node.children?.forEach(visit);
  }
  visit(tree);
  return items;
}

/** Shared by the TOC and rendered Markdown: one parser and one anchor algorithm. */
export function extractToc(content: string, prefix = "") {
  return assignHeadingIds(parser.parse(content), prefix);
}

export function remarkHeadingIds(options: { prefix?: string } = {}) {
  return (tree: MarkdownNode) => { assignHeadingIds(tree, options.prefix); };
}

/** Sections remain authored in Markdown, not copied into another frontmatter field. */
export function extractArticleSections(content: string, extractTldr: boolean) {
  const tree = parser.parse(content);
  const nodes = tree.children;
  const ranges: { start: number; end: number; kind: "faq" | "tldr" }[] = [];
  let faq: { title: string; content: string } | undefined;
  let tldr: string | undefined;
  nodes.forEach((node, index) => {
    if (node.type !== "heading" || node.depth !== 2) return;
    const title = textOf(node);
    const isFaq = /^(faq|frequently asked questions|常见问题)$/i.test(title.trim());
    const isTldr = extractTldr && /^tl;?dr$/i.test(title.trim());
    if ((!isFaq || faq) && (!isTldr || tldr)) return;
    const next = nodes.slice(index + 1).find((n) => n.type === "heading" && n.depth <= 2);
    const start = node.position!.start.offset!;
    const end = next?.position?.start.offset ?? content.length;
    const body = content.slice(node.position!.end.offset!, end).trim();
    if (!body) return;
    if (isFaq && !faq) faq = { title, content: body };
    else if (isTldr && !tldr) tldr = body;
    else return;
    ranges.push({ start, end, kind: isFaq ? "faq" : "tldr" });
  });
  let body = content;
  [...ranges].reverse().forEach(({ start, end }) => {
    body = body.slice(0, start) + body.slice(end);
  });
  // Reference definitions have document scope, even when authored in a blockquote.
  // Supply that same context to each separately rendered region.
  const definitions: string[] = [];
  function collectDefinitions(node: MarkdownNode) {
    if (node.type === "definition" && node.identifier && node.url !== undefined) {
      const label = (node.label ?? node.identifier).replace(/\\/g, "\\\\").replace(/([\[\]])/g, "\\$1");
      const url = node.url.replace(/</g, "%3C").replace(/>/g, "%3E").replace(/\r?\n/g, "%0A");
      const title = node.title == null ? "" : ` "${node.title.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
      definitions.push(`[${label}]: <${url}>${title}`);
    }
    node.children?.forEach(collectDefinitions);
  }
  collectDefinitions(tree);
  const withContext = (value: string) => [definitions.join("\n"), value.trim()].filter(Boolean).join("\n\n");
  body = withContext(body);
  if (faq) faq.content = withContext(faq.content);
  if (tldr) tldr = withContext(tldr);

  const targets = {
    body: extractToc(body, "content-"),
    faq: extractToc(faq?.content ?? "", "faq-"),
    tldr: extractToc(tldr ?? "", "summary-"),
  };
  const cursors = { body: 0, faq: 0, tldr: 0 };
  const links: Record<string, string> = {};
  assignHeadingIds(tree, "", (node, originalId) => {
    const offset = node.position!.start.offset!;
    const range = ranges.find((item) => offset >= item.start && offset < item.end);
    if (range && offset === range.start) {
      links[originalId] = range.kind === "faq" ? "article-faq" : "article-summary";
      return;
    }
    const region = range?.kind ?? "body";
    const target = targets[region][cursors[region]++];
    if (target) links[originalId] = target.id;
  });
  return { body, faq, tldr, links };
}

function readableText(node: MarkdownNode): string {
  if (node.type === "break") return "\n";
  if (node.type === "definition" || node.type === "html") return "";
  if (node.value !== undefined) return node.value;
  if (node.alt) return node.alt;
  const inline = ["paragraph", "heading", "strong", "emphasis", "link", "linkReference", "delete"].includes(node.type);
  return node.children?.map(readableText).filter(Boolean).join(inline ? "" : "\n") ?? "";
}

/** Derived from exactly the Markdown region rendered by FaqSection; nothing is stored twice. */
export function extractArticleFaq(content: string) {
  const tree = parser.parse(content);
  const headings = tree.children.filter((node) => node.type === "heading" && node.depth === 2 && /^(faq|frequently asked questions|常见问题)$/i.test(textOf(node).trim()));
  const errors: string[] = [];
  const items: { question: string; answer: string }[] = [];
  if (!headings.length) return { present: false, items, errors };
  if (headings.length > 1) errors.push("Use one FAQ section per article");
  const section = extractArticleSections(content, false).faq;
  if (!section) return { present: true, items, errors: [...errors, "FAQ section cannot be empty"] };
  let current: { question: string; nodes: MarkdownNode[] } | undefined;
  const seen = new Set<string>();
  function finish() {
    if (!current) return;
    const question = current.question.trim();
    const answer = current.nodes.map(readableText).filter(Boolean).join("\n\n").trim();
    const key = question.normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
    if (!question || !answer) errors.push("Each FAQ question needs a non-empty question and answer");
    else if (seen.has(key)) errors.push(`Duplicate FAQ question: ${question}`);
    else { seen.add(key); items.push({ question, answer }); }
  }
  for (const node of parser.parse(section.content).children as MarkdownNode[]) {
    if (node.type === "definition") continue;
    const children = node.children?.filter((child) => child.type !== "text" || child.value?.trim());
    const boldQuestion = node.type === "paragraph" && children?.length === 1 && children[0]?.type === "strong" && /[?？]$/.test(textOf(node).trim());
    if ((node.type === "heading" && node.depth === 3) || boldQuestion) {
      finish();
      current = { question: readableText(node), nodes: [] };
    } else if (current) current.nodes.push(node);
  }
  finish();
  if (!items.length && !errors.length) errors.push("FAQ needs questions written as H3 headings or standalone bold question paragraphs ending in ? or ？");
  return { present: true, items, errors };
}

export function validateArticleContent(content: string, requireFaq = true): string[] {
  const tree = parser.parse(content);
  const faq = extractArticleFaq(content);
  const errors = [...faq.errors];
  const summaries = tree.children.filter((node) => node.type === "heading" && node.depth === 2 && /^tl;?dr$/i.test(textOf(node).trim()));
  if (summaries.length > 1) errors.push("Use one Markdown TL;DR section per article");
  for (const heading of summaries) {
    const index = tree.children.indexOf(heading);
    const remainder = tree.children.slice(index + 1);
    const nextHeading = remainder.findIndex((node) => node.type === "heading" && node.depth <= 2);
    const summaryNodes = nextHeading < 0 ? remainder : remainder.slice(0, nextHeading);
    if (!summaryNodes.map(readableText).join("").trim()) errors.push("TL;DR section cannot be empty");
  }
  if (!readableText(tree).trim()) errors.push("Article body cannot be empty");
  if (tree.children.some((node) => node.type === "heading" && node.depth === 1)) errors.push("Use H2/H3 in the body; the article header already supplies H1");
  if (requireFaq && !faq.present) errors.push("Published articles require an authored FAQ section");
  return errors;
}

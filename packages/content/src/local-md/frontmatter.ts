import { postFrontmatterBaseSchema } from "@openblog/core";
import { parseDocument } from "yaml";

/** YAML frontmatter only: never execute language-tagged JavaScript metadata. */
export function parseMarkdownFrontmatter(raw: string): { data: unknown; content: string } {
  const opening = /^\uFEFF?---[ \t]*(?:\r?\n|$)/.exec(raw);
  if (!opening) {
    if (/^\uFEFF?---\S/.test(raw)) throw new Error("Only YAML frontmatter is supported.");
    return { data: {}, content: raw };
  }
  const rest = raw.slice(opening[0].length);
  const closing = /^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m.exec(rest);
  if (!closing) throw new Error("YAML frontmatter is missing its closing delimiter.");
  const document = parseDocument(rest.slice(0, closing.index), { merge: true, uniqueKeys: true });
  if (document.errors.length) throw document.errors[0];
  if (document.warnings.length) throw document.warnings[0];
  return {
    data: document.toJS({ maxAliasCount: 100 }) ?? {},
    content: rest.slice(closing.index + closing[0].length),
  };
}

const scope = postFrontmatterBaseSchema.pick({ sites: true });

export function belongsToSite(data: unknown, siteId?: string) {
  const { sites } = scope.parse(data);
  return !sites || Boolean(siteId && sites.includes(siteId));
}

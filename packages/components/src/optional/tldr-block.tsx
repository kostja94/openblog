"use client";

import { obBg, obBorder, obMuted } from "../tokens";
import { MarkdownContent } from "../required/markdown-content";

export function TldrBlock({ content, headingLinks }: { content: string; headingLinks?: Record<string, string> }) {
  if (!content.trim()) return null;
  return (
    <aside id="article-summary" className={`mt-8 scroll-mt-24 rounded-xl border p-5 ${obBorder} ${obBg}`}>
      <p className={`text-sm font-semibold uppercase tracking-[0.12em] ${obMuted}`}>
        TL;DR
      </p>
      <MarkdownContent content={content} headingPrefix="summary-" headingLinks={headingLinks} className="mt-3" />
    </aside>
  );
}

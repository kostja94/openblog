import { MarkdownContent } from "./markdown-content";
import { obBorderT, obText } from "../tokens";

/** Expanded answers preserve rich Markdown and remain readable without interaction. */
export function FaqSection({ title, content, headingLinks }: { title: string; content: string; headingLinks?: Record<string, string> }) {
  if (!content.trim()) return null;
  return (
    <section aria-labelledby="article-faq" className={`mt-12 pt-8 ${obBorderT}`}>
      <h2 id="article-faq" className={`scroll-mt-24 text-2xl font-semibold tracking-tight ${obText}`}>
        {title}
      </h2>
      <MarkdownContent content={content} headingPrefix="faq-" headingLinks={headingLinks} className="mt-6 space-y-4" />
    </section>
  );
}

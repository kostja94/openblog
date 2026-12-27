"use client";

import { useEffect, useRef, useState } from "react";
import { search, type SearchDocument } from "@openblog/core";
import { BlogLink } from "../blog-link";
import { useSiteHelpers } from "../provider";
import { obBorder, obMuted, obSurface, obText } from "../tokens";

export function ArticleSearch() {
  const site = useSiteHelpers();
  const chinese = site.runtime.site.locale.startsWith("zh");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(20);
  const [docs, setDocs] = useState<SearchDocument[]>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  async function load() {
    if (loading || docs) return;
    setFailed(false);
    setLoading(true);
    try {
      const response = await fetch(site.blogPath("search.json"));
      if (!response.ok) throw new Error("Unavailable");
      const payload = await response.json();
      if (!Array.isArray(payload)) throw new Error("Invalid index");
      setDocs(payload);
    } catch { setFailed(true); }
    finally { setLoading(false); }
  }
  const results = docs ? search(docs, query) : [];
  const label = chinese ? "搜索文章" : "Search articles";
  return <section role="search" aria-label={label} className="max-w-3xl">
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        className={"pointer-events-none absolute left-4 top-3.5 size-5 " + obMuted}>
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      <input type="search" placeholder={label} value={query} maxLength={150} onFocus={load}
        onChange={event => { setQuery(event.target.value); setLimit(20); void load(); }}
        className={"w-full rounded-lg border py-3 pl-12 pr-4 text-base focus-visible:outline-2 " + obBorder + " " + obSurface + " " + obText}/>
    </label>
    <div aria-live="polite" className={"mt-2 text-sm " + obMuted}>
      {loading ? (chinese ? "加载中…" : "Loading…") : failed ?
        <button className="underline" type="button" onClick={load}>{chinese ? "加载失败，重试" : "Search unavailable. Retry"}</button>
        : query.trim() && docs ? (chinese ? results.length + " 条结果" : results.length + " results") : null}
    </div>
    <ul>{results.slice(0, limit).map(item => <li key={item.slug} className={"border-b py-4 " + obBorder}>
      <BlogLink href={site.postPath(item.slug)} className="font-medium hover:underline">{item.title}</BlogLink>
      <p className={"mt-1 text-sm " + obMuted}>{item.excerpt}</p>
    </li>)}</ul>
    {results.length > limit && <button type="button" className="mt-4 min-h-11 underline"
      onClick={() => setLimit(n => n + 20)}>{chinese ? "显示更多" : "Show more"}</button>}
  </section>;
}

export function ReadingProgress() {
  const bar = useRef<HTMLProgressElement>(null);
  useEffect(() => {
    const el = bar.current;
    const article = el?.closest("article");
    if (!el || !article) return;
    const update = () => {
      const rect = article.getBoundingClientRect();
      el.value = rect.height <= window.innerHeight ? 1 : Math.max(0, Math.min(1, -rect.top / (rect.height - window.innerHeight)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(article);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return <progress ref={bar} aria-label="Reading progress" className="fixed inset-x-0 top-0 z-50 h-1 w-full accent-[var(--ob-color-accent)]" max="1" />;
}

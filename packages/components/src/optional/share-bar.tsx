"use client";

import { useCallback, useState } from "react";

import { obBorder, obBorderT, obHoverBorder, obMuted, obText } from "../tokens";

export function ShareBar({ url, title }: { url: string; title: string }) {
  const [status, setStatus] = useState("");
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch {
      setStatus("Could not copy. Copy the link from your browser’s address bar.");
    }
  }, [url]);

  const actionClass = `inline-flex h-10 w-10 items-center justify-center rounded-full border focus-visible:outline-2 focus-visible:outline-offset-2 ${obBorder} ${obText} ${obHoverBorder}`;

  return (
    <section aria-label="Share" className={`mt-6 pt-6 ${obBorderT}`}>
      <h2 className={`text-sm font-medium uppercase tracking-[0.15em] ${obMuted}`}>Share</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copyLink} className={actionClass} title="Copy link">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l2-2" /></svg>
          <span className="sr-only">Copy link</span>
        </button>
        <a
          href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
          className={actionClass}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on X"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.2-8.3L1.8 2h6.5l4.4 6.8L18.9 2Zm-1.1 18h1.7L7.4 3.9H5.6L17.8 20Z" /></svg>
          <span className="sr-only">Share on X</span>
        </a>
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          className={actionClass}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on LinkedIn"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M4.5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h3v12H3V9Zm5 0h3v1.6c.8-1.2 1.9-1.9 3.5-1.9 3.2 0 4.5 2 4.5 5.3V21h-3v-6.3c0-1.8-.4-3-2.1-3-1.9 0-2.9 1.3-2.9 3.4V21H8V9Z" /></svg>
          <span className="sr-only">Share on LinkedIn</span>
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          className={actionClass}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on Facebook"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M14 22v-9h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.4A25 25 0 0 0 15 1c-3 0-5 1.8-5 5v3H7v4h3v9h4Z" /></svg>
          <span className="sr-only">Share on Facebook</span>
        </a>
      </div>
      <p role="status" className={`mt-2 text-xs ${obMuted}`}>{status}</p>
    </section>
  );
}

/** @deprecated Use ShareBar */
export function ShareButtons(props: { url: string; title: string }) {
  return <ShareBar {...props} />;
}

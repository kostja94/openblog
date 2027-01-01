"use client";

import { useEffect, useRef, useState } from "react";

import { obMuted } from "../tokens";
import { cn } from "../utils";
import { isXStatusUrl, normalizeXStatusUrl } from "./x-status-url";

const TWITTER_WIDGETS_SRC = "https://platform.twitter.com/widgets.js";

declare global {
  interface Window {
    twttr?: {
      widgets: {
        load: (element?: HTMLElement) => void;
      };
    };
  }
}

const TIMEOUT_MS = 12000;
let widgetsScriptPromise: Promise<void> | null = null;

function loadTwitterWidgets(): Promise<void> {
  if (window.twttr?.widgets?.load) return Promise.resolve();
  if (widgetsScriptPromise) return widgetsScriptPromise;

  widgetsScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TWITTER_WIDGETS_SRC}"]`);
    const script = existing ?? document.createElement("script");
    const timer = window.setTimeout(fail, TIMEOUT_MS);
    function cleanup() {
      window.clearTimeout(timer);
      script.removeEventListener("load", ready);
      script.removeEventListener("error", fail);
    }
    function fail() {
      cleanup();
      if (!existing) script.remove();
      reject(new Error("X widgets unavailable"));
    }
    function ready() {
      if (!window.twttr?.widgets?.load) return fail();
      cleanup();
      resolve();
    }
    script.addEventListener("load", ready);
    script.addEventListener("error", fail);
    if (!existing) {
      script.src = TWITTER_WIDGETS_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
  }).catch((error) => {
    widgetsScriptPromise = null;
    throw error;
  });
  return widgetsScriptPromise;
}

export function XEmbed({ url }: { url?: string }) {
  if (!url || !isXStatusUrl(url)) return null;
  const source = normalizeXStatusUrl(url);
  return <Post key={source} source={source} />;
}

function Post({ source }: { source: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "mounted" | "fallback">("loading");

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    // The provider may replace its entire subtree. Keep React and the source link outside it.
    const slot = document.createElement("div");
    container.appendChild(slot);
    let active = true;
    const timer = window.setTimeout(() => finish("fallback"), TIMEOUT_MS);
    const observer = new MutationObserver(inspect);
    function inspect() {
      if (slot.querySelector("iframe")) finish("mounted");
    }
    function stop() {
      active = false;
      observer.disconnect();
      window.clearTimeout(timer);
    }
    function finish(result: "mounted" | "fallback") {
      if (!active) return;
      stop();
      if (result === "fallback") slot.remove();
      setState(result);
    }
    loadTwitterWidgets().then(() => {
      if (!active) return;
      const quote = document.createElement("blockquote");
      quote.className = "twitter-tweet";
      quote.dataset.dnt = "true";
      const link = document.createElement("a");
      link.href = source;
      quote.appendChild(link);
      slot.appendChild(quote);
      observer.observe(slot, { childList: true, subtree: true });
      window.twttr?.widgets.load(slot);
      inspect();
    }).catch(() => finish("fallback"));

    return () => {
      stop();
      slot.remove();
    };
  }, [source]);

  return (
    <div className="my-6" role="group" aria-label="Embedded X post" data-x-state={state}>
      <div ref={host} aria-busy={state === "loading"} />
      <a href={source} target="_blank" rel="noopener noreferrer"
        className={cn("text-sm underline underline-offset-4", obMuted)}>
        View post on X
      </a>
    </div>
  );
}

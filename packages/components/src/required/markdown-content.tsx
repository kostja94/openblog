"use client";

import type { Element } from "hast";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useMemo, useRef, useState } from "react";

import { extractToc, remarkHeadingIds } from "@openblog/core";

import { XEmbed } from "../optional/x-embed";
import { getParagraphXStatusUrl } from "../optional/x-markdown";
import { useOpenBlog } from "../provider";
import {
  obBorder,
  obCodeBg,
  obCodeFg,
  obMuted,
  obSurface,
  obText,
} from "../tokens";
import { cn } from "../utils";

type MarkdownContentProps = {
  content: string;
  className?: string;
  headingPrefix?: string;
  headingLinks?: Record<string, string>;
};

/** Only standalone Markdown images become figures; mixed inline content stays a paragraph. */
function standaloneImage(node?: Element): Element | undefined {
  const children = node?.children.filter((child) => child.type !== "text" || child.value.trim());
  if (children?.length !== 1 || children[0]?.type !== "element") return undefined;
  const child = children[0];
  if (child.tagName === "img") return child;
  if (child.tagName === "a" && child.children.length === 1) {
    const image = child.children[0];
    if (image?.type === "element" && image.tagName === "img") return image;
  }
  return undefined;
}

/** Preserve native navigation without JS and keep authored links out of the viewer. */
function ImageViewer({ src, alt, children }: { src: string; alt: string; children: React.ReactNode }) {
  const trigger = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const label = alt || "Full-size image";

  return (
    <>
      <a
        ref={trigger}
        href={src}
        aria-label={`View full size: ${label}`}
        aria-haspopup="dialog"
        className="inline-block max-w-full cursor-zoom-in"
        onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const viewer = dialog.current;
          if (!viewer?.showModal) return;
          viewer.showModal();
          event.preventDefault();
          setOpen(true);
        }}
      >
        {children}
      </a>
      <dialog
        ref={dialog}
        aria-label={label}
        className="m-auto max-h-[95dvh] max-w-[95vw] overflow-auto overscroll-contain p-0 backdrop:bg-black/70"
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <button
          type="button"
          className="sticky left-0 top-0 block bg-black px-4 py-2 text-white"
          onClick={() => dialog.current?.close()}
        >
          Close
        </button>
        {open && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="block h-auto max-w-none" />
        )}
      </dialog>
    </>
  );
}

export function MarkdownContent({ content, className, headingPrefix = "", headingLinks }: MarkdownContentProps) {
  const { optional } = useOpenBlog();
  const xEmbedEnabled = optional.xEmbed;
  const localHeadingIds = useMemo(() => new Set(extractToc(content).map((item) => item.id)), [content]);

  const components = useMemo(
    () => ({
      h1: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h1"> & { node?: Element }) => (
        <h1 className={cn("mb-5 mt-12 scroll-mt-24 text-3xl font-semibold tracking-tight", obText)} {...props}>{children}</h1>
      ),
      h2: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h2"> & { node?: Element }) => {
        return (
          <h2
            className={cn(
              "scroll-mt-24 mb-4 mt-10 text-2xl font-semibold tracking-tight",
              obText,
            )}
            {...props}
          >
            {children}
          </h2>
        );
      },
      h3: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h3"> & { node?: Element }) => {
        return (
          <h3
            className={cn("scroll-mt-24 mb-3 mt-8 text-xl font-semibold", obText)}
            {...props}
          >
            {children}
          </h3>
        );
      },
      h4: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h4"> & { node?: Element }) => (
        <h4 className={cn("mb-3 mt-7 scroll-mt-24 text-lg font-semibold", obText)} {...props}>{children}</h4>
      ),
      h5: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h5"> & { node?: Element }) => (
        <h5 className={cn("mb-3 mt-6 scroll-mt-24 text-base font-semibold", obText)} {...props}>{children}</h5>
      ),
      h6: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"h6"> & { node?: Element }) => (
        <h6 className={cn("mb-3 mt-6 scroll-mt-24 text-sm font-semibold", obText)} {...props}>{children}</h6>
      ),
      p: ({
        children,
        node,
        ...props
      }: React.ComponentPropsWithoutRef<"p"> & { node?: Element }) => {
        const image = standaloneImage(node);
        if (!image && xEmbedEnabled) {
          const statusUrl = getParagraphXStatusUrl(node);
          if (statusUrl) {
            return <XEmbed url={statusUrl} />;
          }
        }

        if (image) {
          const caption = image.properties.title;
          const src = node?.children.includes(image) && typeof image.properties.src === "string"
            ? defaultUrlTransform(image.properties.src)
            : "";
          const alt = typeof image.properties.alt === "string" ? image.properties.alt : "";
          return (
            <figure className="my-8 min-w-0 text-center">
              {src ? <ImageViewer key={src} src={src} alt={alt}>{children}</ImageViewer> : children}
              {typeof caption === "string" && caption.trim() ? (
                <figcaption className={cn("mt-3 text-sm leading-6", obMuted)}>{caption}</figcaption>
              ) : null}
            </figure>
          );
        }

        return (
          <p className={cn("mb-6", obText)} {...props}>
            {children}
          </p>
        );
      },
      ul: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"ul"> & { node?: Element }) => (
        <ul className={cn("mb-6 list-disc space-y-2 pl-6 [&_p]:mb-2", obText)} {...props}>
          {children}
        </ul>
      ),
      ol: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"ol"> & { node?: Element }) => (
        <ol className={cn("mb-6 list-decimal space-y-2 pl-6 [&_p]:mb-2", obText)} {...props}>
          {children}
        </ol>
      ),
      a: ({
        href,
        children,
        node: _node,
        ...props
      }: React.ComponentPropsWithoutRef<"a"> & { node?: Element }) => {
        const isExternal = href?.startsWith("http");
        let target = href;
        if (href?.startsWith("#")) {
          try {
            const id = decodeURIComponent(href.slice(1));
            if (headingLinks && Object.hasOwn(headingLinks, id)) target = `#${headingLinks[id]}`;
            else if (headingPrefix && localHeadingIds.has(id)) target = `#${headingPrefix}${id}`;
          } catch { /* Retain malformed fragments rather than crashing article rendering. */ }
        }
        return (
          <a
            href={target}
            className={cn(
              "font-medium underline decoration-[var(--ob-color-border)] underline-offset-4 hover:decoration-[var(--ob-color-muted)]",
              obText,
            )}
            {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            {...props}
          >
            {children}
          </a>
        );
      },
      code: ({ children, className, node: _node, ...props }: React.ComponentPropsWithoutRef<"code"> & { node?: Element }) => (
        <code
          className={cn("rounded px-1.5 py-0.5 font-mono text-[0.875em]", obCodeBg, obCodeFg, className)}
          {...props}
        >
          {children}
        </code>
      ),
      pre: ({ children, className, node: _node, ...props }: React.ComponentPropsWithoutRef<"pre"> & { node?: Element }) => (
        <pre
          tabIndex={0}
          role="group"
          aria-label="Code block"
          className={cn(
            "my-6 max-w-full overflow-x-auto whitespace-pre rounded-xl border p-4 text-sm leading-6 [overflow-wrap:normal] [&>code]:block [&>code]:min-w-full [&>code]:w-max [&>code]:rounded-none [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-inherit",
            obBorder,
            obCodeBg,
            obCodeFg,
            className,
          )}
          {...props}
        >
          {children}
        </pre>
      ),
      blockquote: ({
        children,
        node: _node,
        ...props
      }: React.ComponentPropsWithoutRef<"blockquote"> & { node?: Element }) => (
        <blockquote
          className={cn(
            "my-8 border-l-4 border-[var(--ob-color-border)] pl-5 [&>p]:text-inherit [&>p:last-child]:mb-0",
            obMuted,
          )}
          {...props}
        >
          {children}
        </blockquote>
      ),
      img: ({ node: _node, alt = "", className, ...props }: React.ComponentPropsWithoutRef<"img"> & { node?: Element }) => (
        // Native images retain intrinsic dimensions and support arbitrary local/remote Markdown sources.
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={alt} loading="lazy" decoding="async" className={cn("inline-block h-auto w-auto max-w-full rounded-lg align-middle", className)} {...props} />
      ),
      table: ({ children, node: _node, className, ...props }: React.ComponentPropsWithoutRef<"table"> & { node?: Element }) => (
        <div role="region" aria-label="Scrollable table" tabIndex={0} className={cn("my-8 max-w-full overflow-x-auto rounded-lg border", obBorder)}>
          <table className={cn("w-full border-collapse text-left text-sm leading-6", className)} {...props}>{children}</table>
        </div>
      ),
      th: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"th"> & { node?: Element }) => (
        <th scope="col" className={cn("min-w-32 border-b px-4 py-3 align-top font-semibold", obBorder, obSurface)} {...props}>{children}</th>
      ),
      td: ({ children, node: _node, ...props }: React.ComponentPropsWithoutRef<"td"> & { node?: Element }) => (
        <td className={cn("min-w-32 border-b px-4 py-3 align-top", obBorder)} {...props}>{children}</td>
      ),
      hr: ({ node: _node, ...props }: React.ComponentPropsWithoutRef<"hr"> & { node?: Element }) => (
        <hr className={cn("my-10 border-0 border-t", obBorder)} {...props} />
      ),
    }),
    [xEmbedEnabled, headingPrefix, headingLinks, localHeadingIds],
  );

  return (
    <div className={cn("markdown-content min-w-0 max-w-[70ch] text-base leading-7 [overflow-wrap:anywhere] sm:text-[1.0625rem] sm:leading-8", obText, className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, [remarkHeadingIds, { prefix: headingPrefix }]]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

"use client";

export function ArticleCta({ label, href, slug, track }: { label: string; href: string; slug: string; track?: boolean }) {
  if (!/^(https:\/\/|\/(?!\/))/.test(href) || /[\s\\]/.test(href)) throw new Error("Expected HTTPS or a local CTA");
  return <a className="my-8 inline-flex min-h-11 items-center rounded-lg bg-[var(--ob-color-primary)] px-5 font-medium text-[var(--ob-color-primary-fg)]"
    href={href} onClick={() => {
      if (track) window.dispatchEvent(new CustomEvent("openblog:cta", { detail: { slug } }));
    }}>{label}</a>;
}

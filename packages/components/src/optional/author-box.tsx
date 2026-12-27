"use client";

import { BlogLink as Link } from "../blog-link";

import type { AuthorProfile } from "@openblog/core";

import { useOpenBlog, useSiteHelpers } from "../provider";
import { obBorder, obHoverText, obMuted, obSurface, obText } from "../tokens";

export function AuthorBox({ author, variant = "card" }: { author: AuthorProfile; variant?: "card" | "profile" }) {
  const { features } = useOpenBlog();
  const site = useSiteHelpers();

  if (!features.authors || (variant === "card" && !author.bio && !author.avatar && !author.linkedin && !author.experience?.length && !author.sameAs?.length)) {
    return null;
  }

  const Heading = variant === "profile" ? "h1" : "h2";
  const links = [...new Set(author.sameAs ?? [])].filter((url) => url !== author.linkedin);
  return (
    <section aria-label={`About ${author.name}`} className={`mt-10 rounded-2xl border p-6 ${obBorder} ${obSurface}`}>
      {variant === "card" ? <p className={`text-sm font-medium uppercase tracking-[0.15em] ${obMuted}`}>Written by</p> : null}
      <div className="mt-3 flex items-start gap-4">
        {author.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={author.avatar} alt="" width={80} height={80} className="h-20 w-20 shrink-0 rounded-full object-cover" />
        ) : null}
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <Heading className={`text-2xl font-semibold tracking-tight ${obText}`}>
            {variant === "profile" ? author.name : <Link href={site.authorPath(author.slug)} className={obHoverText}>{author.name}</Link>}
          </Heading>
          {author.bio ? <p className={`mt-3 whitespace-pre-line leading-7 ${obMuted}`}>{author.bio}</p> : null}
          {variant === "profile" && author.experience?.length ? <ul aria-label="Experience" className={`mt-4 list-disc space-y-2 pl-5 ${obMuted}`}>{author.experience.map((item, index) => <li key={index}>{item}</li>)}</ul> : null}
          {author.linkedin || links.length ? <div className="mt-4 flex flex-wrap gap-4 text-sm">
            {author.linkedin ? <a href={author.linkedin} target="_blank" rel="me noopener noreferrer" className={`underline underline-offset-4 ${obText}`}>LinkedIn</a> : null}
            {links.map((url) => <a key={url} href={url} target="_blank" rel="me noopener noreferrer" className={`underline underline-offset-4 ${obText}`}>{new URL(url).hostname}</a>)}
          </div> : null}
        </div>
      </div>
    </section>
  );
}

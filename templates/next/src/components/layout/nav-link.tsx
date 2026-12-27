"use client";

import { BlogLink as Link } from "@openblog/components";
import { usePathname } from "next/navigation";
import type { SiteNavLink } from "@/chrome/site-chrome";
import { cn } from "@/lib/utils";

export function NavLink({ link, base }: { link: SiteNavLink; base: string }) {
  const pathname = usePathname();
  const href = link.href;
  const isActive =
    link.match === "blog"
      ? base === "/" || pathname === base || pathname.startsWith(base + "/")
      : link.match === "exact"
        ? pathname === href
        : false;

  const className = cn(
    "text-sm font-medium text-[var(--ob-color-muted)] transition hover:text-[var(--ob-color-text)]",
    isActive && "text-[var(--ob-color-text)]",
  );

  if (link.external || link.href.startsWith("http")) {
    return (
      <a href={link.href} className={className} target="_blank" rel="noreferrer">
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

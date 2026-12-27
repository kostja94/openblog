import type { ComponentPropsWithoutRef } from "react";
import NextLink from "next/link";

// Static hosts only have HTML. Avoid Next prefetch and client-router RSC requests.
export function BlogLink(props: ComponentPropsWithoutRef<"a"> & { href: string }) {
  if (process.env.OPENBLOG_STATIC === "1") return <a {...props} />;
  return <NextLink {...props} />;
}

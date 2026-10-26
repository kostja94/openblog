/**
 * Subdomain deploy routing — rewrites public URLs to internal /blog/* paths.
 * Active only when DEPLOY_MODE=subdomain; no-op for subdirectory/standalone.
 *
 * Next.js 16+ deprecates middleware.ts in favor of proxy.ts. This template keeps
 * middleware.ts for Next.js 15 compatibility. See docs/DEPLOY-ROUTING.md.
 */
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  // Next config injects the same resolved values used by UI, metadata and feeds.
  const mode = process.env.OPENBLOG_DEPLOY_MODE;
  const base = process.env.OPENBLOG_BLOG_BASE_PATH ?? "/blog";
  if (mode !== "subdomain" && base === "/blog") return NextResponse.next();
  const { pathname } = request.nextUrl;
  const under = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  let suffix: string;
  if (mode !== "subdomain" && base && base !== "/") {
    if (!under(base)) return NextResponse.next();
    suffix = pathname.slice(base.length) || "/";
  } else {
    if (under("/blog") || under("/_next") || under("/api")) return NextResponse.next();
    suffix = pathname;
  }
  const socialImage = /^\/[a-z0-9]+(?:-[a-z0-9]+)*\/og\.png$/.test(suffix);
  const sitemap = suffix === "/sitemap.xml";
  const feed = suffix === "/rss.xml";
  if (feed && process.env.FEATURES_RSS === "false") return NextResponse.next();
  if (!socialImage && !sitemap && !feed && suffix.includes(".")) return NextResponse.next();
  const target = request.nextUrl.clone();
  target.pathname = suffix === "/" ? "/blog" : `/blog${suffix}`;
  return NextResponse.rewrite(target);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

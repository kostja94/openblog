import type { Metadata } from "next";

import { OpenBlogProvider } from "@openblog/components";

import { absoluteUrl, site } from "@/config/site";
import { config, siteRuntime, getThemeColorModeClass } from "@/lib/openblog-config";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: {
    default: site.name,
    template: `%s | ${site.name}`,
  },
  description: site.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Serialize public routing values only, never a build machine's content path.
  const browserConfig = {
    ...config,
    redirects: undefined,
    content: { ...config.content, options: { dir: "content/blog" } },
    site: { ...config.site, url: siteRuntime.siteUrl, deployMode: siteRuntime.deployMode,
      blogBasePath: siteRuntime.blogBasePath || "/" },
  };
  return (
    <html
      lang={site.locale.replace(/_/g, "-")}
      className={`${getThemeColorModeClass()} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--ob-color-bg)] text-[var(--ob-color-text)]">
        <OpenBlogProvider config={browserConfig}>
          {children}
        </OpenBlogProvider>
      </body>
    </html>
  );
}

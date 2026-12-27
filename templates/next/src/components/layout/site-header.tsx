import Image from "next/image";
import { BlogLink as Link } from "@openblog/components";
import { NavLink } from "./nav-link";

import { chromeBrand } from "@/chrome/brand";
import { headerLinks } from "@/chrome/site-chrome";
import { blogPath } from "@/config/site";

function SiteLogo() {
  const { logo, logoAlt, homeUrl } = chromeBrand;
  const isExternalHome = homeUrl.startsWith("http");

  const logoContent = logo ? (
    <>
      {logo.startsWith("http") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={logoAlt} className="h-8 w-auto" />
      ) : (
        <Image src={logo} alt={logoAlt} width={32} height={32} className="h-8 w-auto" />
      )}
      <span className="font-semibold tracking-tight text-[var(--ob-color-text)]">{logoAlt}</span>
    </>
  ) : (
    <span className="font-semibold tracking-tight text-[var(--ob-color-text)]">{logoAlt}</span>
  );

  const className = "flex items-center gap-2";

  if (isExternalHome) {
    return (
      <a href={homeUrl} className={className}>
        {logoContent}
      </a>
    );
  }

  return (
    <Link href={homeUrl} className={className}>
      {logoContent}
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--ob-color-border)] bg-[var(--ob-color-surface)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        <SiteLogo />
        <nav className="flex flex-wrap items-center gap-5">
          {headerLinks.map((link) => (
            <NavLink key={link.label} link={link} base={blogPath()} />
          ))}
        </nav>
      </div>
    </header>
  );
}

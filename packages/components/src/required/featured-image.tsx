"use client";

import Image from "next/image";

import { obBorder, obSurface } from "../tokens";
import { cn } from "../utils";

export function FeaturedImage({
  src,
  alt,
  className,
  placement = "hero",
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  placement?: "hero" | "card";
  priority?: boolean;
}) {
  const resolved = /^(https?:\/\/|\/)/i.test(src) ? src : `/${src}`;
  const isExternal = /^https?:\/\//i.test(resolved);

  return (
    <figure className={cn(`relative mt-8 aspect-[1200/630] overflow-hidden rounded-2xl border ${obBorder} ${obSurface}`, className)}>
      {isExternal ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolved}
          alt={alt}
          className="absolute inset-0 h-full w-full object-contain"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
        />
      ) : (
        <Image
          src={resolved}
          alt={alt}
          fill
          sizes={placement === "card" ? "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" : "(min-width: 1280px) 1120px, 100vw"}
          className="object-contain"
          priority={priority}
        />
      )}
    </figure>
  );
}

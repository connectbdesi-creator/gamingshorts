"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A game picture from RAWG. Removes itself if it cannot load, so a dead link
 * leaves the parent's plain background rather than a broken-image icon.
 */
export function RemoteImage({
  src,
  alt,
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  /** For the picture at the top of a page: loads straight away instead of waiting for the layout. */
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    // The site is exported as static files, so there is no server for next/image to resize on.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // It may have failed before React attached onError.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
  );
}

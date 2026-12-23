import type { Metadata } from "next";

/** The one place to change the site's name. */
export const SITE_NAME = "GamersHUD";
export const SITE_TAGLINE = "Gaming news in 60 words";
export const SITE_DESCRIPTION =
  "Video game news, upcoming games, leaks, releases and reviews for every platform, in 60 words or fewer, each linked to the original report.";

const DEFAULT_SITE_URL = "https://gamershud.com";

export function getSiteUrl(): string {
  // `||` rather than `??`: a host can define the variable with an empty value,
  // which `new URL("")` would throw on.
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
}

/** Shown when a page has no picture of its own. */
export const DEFAULT_SHARE_IMAGE = "/opengraph-image.png";

/** Title, description, address and share card for a page. Without these, a shared link shows the homepage's. */
export function pageMetadata({ title, description, pathname }: { title: string; description: string; pathname: string }): Metadata {
  return {
    title,
    description,
    alternates: pageAlternates(pathname),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: `${getSiteUrl()}${pathname}`,
      images: [{ url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [DEFAULT_SHARE_IMAGE] },
  };
}

/**
 * A page's own `alternates` replaces the root layout's entirely, so the RSS
 * link has to be repeated alongside every canonical URL.
 */
export function pageAlternates(pathname: string): Metadata["alternates"] {
  return {
    canonical: `${getSiteUrl()}${pathname}`,
    types: { "application/rss+xml": [{ url: "/feed.xml", title: `${SITE_NAME} RSS Feed` }] },
  };
}

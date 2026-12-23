import type { Metadata } from "next";

/** The one place to change the site's name. */
export const SITE_NAME = "GamingShorts";
export const SITE_TAGLINE = "Gaming news in 60 words";

const DEFAULT_SITE_URL = "http://localhost:3000";

export function getSiteUrl(): string {
  // `||` rather than `??`: a host can define the variable with an empty value,
  // which `new URL("")` would throw on.
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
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

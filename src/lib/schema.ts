import { getSiteUrl, SITE_NAME } from "@/lib/site";
import type { Card } from "@/types/card";

// Structured data shared by several pages. Search and AI answer engines read it.
// The layout describes the site and its publisher once; everything else points at them by @id.

const ORGANIZATION_ID = `${getSiteUrl()}/#organization`;
const WEBSITE_ID = `${getSiteUrl()}/#website`;

export const PUBLISHER = {
  "@type": "NewsMediaOrganization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: getSiteUrl(),
  logo: { "@type": "ImageObject", url: `${getSiteUrl()}/logo.png`, width: 1200, height: 246 },
};

export function siteSchema(description: string) {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE_NAME,
        url: base,
        description,
        inLanguage: "en-US",
        publisher: { "@id": ORGANIZATION_ID },
      },
      {
        ...PUBLISHER,
        description,
        publishingPrinciples: `${base}/about#how-it-works`,
        correctionsPolicy: `${base}/about#corrections`,
        verificationFactCheckingPolicy: `${base}/about#how-it-works`,
        contactPoint: { "@type": "ContactPoint", contactType: "editorial", url: `${base}/contact` },
      },
    ],
  };
}

type PageType = "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage";

/** Any page: what it is, where it sits, and the things it lists. */
export function pageSchema({
  type = "WebPage",
  name,
  description,
  pathname,
  items = [],
}: {
  type?: PageType;
  name: string;
  description: string;
  pathname: string;
  items?: object[];
}) {
  const base = getSiteUrl();
  const url = `${base}${pathname}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": type,
        "@id": `${url}#page`,
        name,
        description,
        url,
        inLanguage: "en-US",
        isPartOf: { "@id": WEBSITE_ID },
        ...(items.length > 0
          ? {
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: items.length,
                itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, ...item })),
              },
            }
          : {}),
      },
      ...(pathname === "" ? [] : [breadcrumbs([{ name, pathname }])]),
    ],
  };
}

/** A page listing stories. Only reviewed ones are named. */
export function listPageSchema(name: string, description: string, pathname: string, cards: Card[]) {
  return pageSchema({
    type: "CollectionPage",
    name,
    description,
    pathname,
    items: cards
      .filter((c) => c.checked)
      .slice(0, 20)
      .map((c) => ({ name: c.headline, url: `${getSiteUrl()}/news/${c.slug}` })),
  });
}

export function breadcrumbs(trail: { name: string; pathname: string }[]) {
  const base = getSiteUrl();
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", pathname: "" }, ...trail].map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${base}${item.pathname}`,
    })),
  };
}

/** Names a game's entry on its own page, so stories and lists can point at it. */
export function gameId(slug: string): string {
  return `${getSiteUrl()}/game/${slug}#game`;
}

/** Pages without a reviewed story have nothing for a searcher yet. */
export function indexWhenReviewed(cards: Card[]) {
  return cards.some((c) => c.checked) ? {} : { robots: { index: false } };
}

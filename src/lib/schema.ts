import { getSiteUrl, SITE_NAME } from "@/lib/site";
import type { Card } from "@/types/card";

// Structured data shared by several pages. Search and AI answer engines read it.

export const PUBLISHER = {
  "@type": "Organization",
  name: SITE_NAME,
  url: getSiteUrl(),
  logo: { "@type": "ImageObject", url: `${getSiteUrl()}/icon-512.png`, width: 512, height: 512 },
};

/** A page listing stories. Only reviewed ones are named. */
export function listPageSchema(name: string, description: string, pathname: string, cards: Card[]) {
  const base = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name,
        description,
        url: `${base}${pathname}`,
        inLanguage: "en-US",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: cards
            .filter((c) => c.checked)
            .slice(0, 20)
            .map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.headline, url: `${base}/news/${c.slug}` })),
        },
      },
      breadcrumbs([{ name, pathname }]),
    ],
  };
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

/** Pages without a reviewed story have nothing for a searcher yet. */
export function indexWhenReviewed(cards: Card[]) {
  return cards.some((c) => c.checked) ? {} : { robots: { index: false } };
}

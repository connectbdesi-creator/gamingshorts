import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { getArchiveMonths, getCheckedCards, getStoryPicture } from "@/lib/cards";
import { getGameInfo } from "@/lib/game-info";
import { getGameQuestions } from "@/lib/game-questions";
import { getGameIndex } from "@/lib/games";
import { isGameIndexable, isListIndexable, isStoryIndexable } from "@/lib/indexing";
import { PLATFORMS } from "@/lib/platforms";
import { getSiteUrl } from "@/lib/site";
import { escapeXml } from "@/lib/xml";
import type { Card } from "@/types/card";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const cards = getCheckedCards();
  // Only pages that search engines may index, so this must follow the same rules as the pages themselves.
  const games = getGameIndex(cards).filter(({ slug, label }) => {
    const info = getGameInfo(slug);
    return isGameIndexable(cards.filter((c) => c.game === slug), info ? getGameQuestions(label, info).length : 0);
  });

  /** When a page listing these stories last changed. */
  const newest = (match: (card: Card) => boolean = () => true) => cards.find(match)?.published_at;

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, lastModified: newest(), changeFrequency: "hourly", priority: 1 },
    { url: `${base}/news`, lastModified: newest(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/community`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/tip`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/trending`, lastModified: newest(), changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/release-calendar`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/archive`, lastModified: newest(), changeFrequency: "daily", priority: 0.4 },
    ...getArchiveMonths().map(({ month }) => ({
      url: `${base}/archive/${month}`,
      lastModified: newest((c) => c.published_at.startsWith(month)),
      priority: 0.3,
    })),
    { url: `${base}/app`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/privacy-policy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.filter((category) =>
    isListIndexable(cards.filter((c) => c.category === category.slug))
  ).map((c) => ({
    url: `${base}/category/${c.slug}`,
    lastModified: newest((card) => card.category === c.slug),
    changeFrequency: "hourly",
    priority: 0.7,
  }));

  const platformPages: MetadataRoute.Sitemap = PLATFORMS.filter((platform) =>
    isListIndexable(cards.filter((c) => c.platform_tags.includes(platform.slug)))
  ).map((p) => ({
    url: `${base}/platform/${p.slug}`,
    lastModified: newest((card) => card.platform_tags.includes(p.slug)),
    changeFrequency: "hourly",
    priority: 0.6,
  }));

  const gamePages: MetadataRoute.Sitemap = games.map((g) => ({
    url: `${base}/game/${g.slug}`,
    lastModified: g.latestPublishedAt,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  const articlePages: MetadataRoute.Sitemap = cards.filter(isStoryIndexable).map((c) => ({
    url: `${base}/news/${c.slug}`,
    lastModified: c.updated_at ?? c.published_at,
    changeFrequency: "monthly",
    priority: 0.5,
    images: [getStoryPicture(c)?.url].filter((url) => url !== undefined).map(escapeXml),
  }));

  return [...staticPages, ...categoryPages, ...platformPages, ...gamePages, ...articlePages];
}

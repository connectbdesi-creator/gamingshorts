import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { getArchiveMonths, getCheckedCards } from "@/lib/cards";
import { getGameIndex } from "@/lib/games";
import { PLATFORMS } from "@/lib/platforms";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const cards = getCheckedCards();
  const games = getGameIndex(cards);

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/news`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/community`, changeFrequency: "daily", priority: 0.5 },
    { url: `${base}/tip`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/trending`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/release-calendar`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/archive`, changeFrequency: "daily", priority: 0.4 },
    ...getArchiveMonths().map(({ month }) => ({ url: `${base}/archive/${month}`, priority: 0.3 })),
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/privacy-policy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.filter((category) =>
    cards.some((c) => c.category === category.slug)
  ).map((c) => ({
    url: `${base}/category/${c.slug}`,
    changeFrequency: "hourly",
    priority: 0.7,
  }));

  const platformPages: MetadataRoute.Sitemap = PLATFORMS.filter((platform) =>
    cards.some((c) => c.platform_tags.includes(platform.slug))
  ).map((p) => ({
    url: `${base}/platform/${p.slug}`,
    changeFrequency: "hourly",
    priority: 0.6,
  }));

  const gamePages: MetadataRoute.Sitemap = games.map((g) => ({
    url: `${base}/game/${g.slug}`,
    lastModified: g.latestPublishedAt,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  const articlePages: MetadataRoute.Sitemap = cards.map((c) => ({
    url: `${base}/news/${c.slug}`,
    lastModified: c.published_at,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticPages, ...categoryPages, ...platformPages, ...gamePages, ...articlePages];
}

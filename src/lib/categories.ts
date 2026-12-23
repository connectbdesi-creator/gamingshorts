/** `title` heads the category page and its search result. */
export const CATEGORIES = [
  {
    slug: "upcoming",
    label: "Upcoming Games",
    shortLabel: "Upcoming",
    title: "Upcoming Game News",
    description: "New game announcements, trailers and release dates for PC, PlayStation, Xbox, Nintendo and mobile.",
    colorVar: "var(--color-cat-upcoming)",
  },
  {
    slug: "leaks",
    label: "Leaks & Rumors",
    shortLabel: "Leaks",
    title: "Game Leaks and Rumors",
    description: "Video game leaks and rumors, with who said it and where. Treat everything here as unconfirmed.",
    colorVar: "var(--color-cat-leaks)",
  },
  {
    slug: "releases",
    label: "Releases & Launches",
    shortLabel: "Releases",
    title: "New Game Releases",
    description: "Games, expansions and demos that are out now or launching this week, on every platform.",
    colorVar: "var(--color-cat-releases)",
  },
  {
    slug: "reviews",
    label: "Reviews",
    shortLabel: "Reviews",
    title: "Game Reviews",
    description: "What critics think of new games, summed up in 60 words with a link to the full review.",
    colorVar: "var(--color-cat-reviews)",
  },
  {
    slug: "patches",
    label: "Patches & Updates",
    shortLabel: "Patches",
    title: "Game Patches and Updates",
    description: "Game patches, updates and new seasons: what changed and when it arrives.",
    colorVar: "var(--color-cat-patches)",
  },
  {
    slug: "industry",
    label: "Industry & Business",
    shortLabel: "Business",
    title: "Gaming Industry News",
    description: "Studios, sales, layoffs, lawsuits and deals: the business behind video games.",
    colorVar: "var(--color-cat-industry)",
  },
  {
    slug: "esports",
    label: "Esports",
    shortLabel: "Esports",
    title: "Esports News",
    description: "Esports results, teams, tournaments and league news.",
    colorVar: "var(--color-cat-esports)",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

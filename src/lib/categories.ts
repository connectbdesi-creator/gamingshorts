export const CATEGORIES = [
  {
    slug: "upcoming",
    label: "Upcoming Games",
    shortLabel: "Upcoming",
    description: "New game announcements, trailers and release dates for PC, PlayStation, Xbox, Nintendo and mobile.",
    colorVar: "var(--color-cat-upcoming)",
  },
  {
    slug: "leaks",
    label: "Leaks & Rumors",
    shortLabel: "Leaks",
    description: "Video game leaks and rumors, with who said it and where. Treat everything here as unconfirmed.",
    colorVar: "var(--color-cat-leaks)",
  },
  {
    slug: "releases",
    label: "Releases & Launches",
    shortLabel: "Releases",
    description: "Games, expansions and demos that are out now or launching this week, on every platform.",
    colorVar: "var(--color-cat-releases)",
  },
  {
    slug: "reviews",
    label: "Reviews",
    shortLabel: "Reviews",
    description: "What critics think of new games, summed up in 60 words with a link to the full review.",
    colorVar: "var(--color-cat-reviews)",
  },
  {
    slug: "patches",
    label: "Patches & Updates",
    shortLabel: "Patches",
    description: "Game patches, updates and new seasons: what changed and when it arrives.",
    colorVar: "var(--color-cat-patches)",
  },
  {
    slug: "industry",
    label: "Industry & Business",
    shortLabel: "Business",
    description: "Studios, sales, layoffs, lawsuits and deals: the business behind video games.",
    colorVar: "var(--color-cat-industry)",
  },
  {
    slug: "esports",
    label: "Esports",
    shortLabel: "Esports",
    description: "Esports results, teams, tournaments and league news.",
    colorVar: "var(--color-cat-esports)",
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}

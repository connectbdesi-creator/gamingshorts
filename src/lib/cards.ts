import fs from "node:fs";
import path from "node:path";
import { getGameImages } from "@/lib/game-info";
import { largeImage } from "@/lib/images";
import { rankByImportance } from "@/lib/scoring";
import type { Card } from "@/types/card";

const CARDS_JSON_PATH = path.join(process.cwd(), "data", "cards.json");

/** Most stories any list page shows. Older ones stay reachable via /archive. */
export const LIST_LIMIT = 36;
const TRENDING_POOL = 200;

let cache: Card[] | null = null;

/** Every published story, newest first. Reads the filesystem: server only. */
export function getAllCards(): Card[] {
  if (cache) return cache;
  const cards = JSON.parse(fs.readFileSync(CARDS_JSON_PATH, "utf8")) as Card[];
  cache = cards.sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));

  // Each game's stories take turns through its pictures, so neighbours in a
  // list differ. Counting from the oldest keeps a story's picture the same
  // when newer ones arrive.
  const used = new Map<string, number>();
  for (const card of cache.toReversed()) {
    if (card.image) continue;
    const images = card.game ? getGameImages(card.game) : [];
    if (images.length === 0) continue;
    const turn = used.get(card.game!) ?? 0;
    card.game_image = images[turn % images.length];
    used.set(card.game!, turn + 1);
  }
  return cache;
}

/** Reviewed stories: the only ones offered to search engines and feeds. */
export function getCheckedCards(): Card[] {
  return getAllCards().filter((c) => c.checked);
}

export function getCard(slug: string): Card | undefined {
  return getAllCards().find((c) => c.slug === slug);
}

export function getTrendingCards(): Card[] {
  return rankByImportance(getAllCards().slice(0, TRENDING_POOL)).slice(0, LIST_LIMIT);
}

/**
 * The brief: the most important recent stories, at most one per game, so one
 * big release cannot fill it.
 */
export function getBrief(limit = 5): Card[] {
  const games = new Set<string>();
  return getTrendingCards()
    .filter((card) => {
      if (!card.game) return true;
      if (games.has(card.game)) return false;
      games.add(card.game);
      return true;
    })
    .slice(0, limit);
}

/** Up to `limit` stories to read after `card`: same game first, then same category. */
export function getRelatedCards(card: Card, limit: number): Card[] {
  const others = getAllCards().filter((c) => c.id !== card.id);
  const sameGame = card.game ? others.filter((c) => c.game === card.game) : [];
  const sameCategory = others.filter((c) => c.category === card.category);
  return Array.from(new Set([...sameGame, ...sameCategory, ...others.slice(0, limit)])).slice(0, limit);
}

/** The story's picture, wide enough to fill a page or a share card, and who to credit for it. */
export function getStoryPicture(card: Pick<Card, "image" | "game_image">): { url: string; credit: string } | null {
  if (card.image) return card.image;
  return card.game_image ? { url: largeImage(card.game_image), credit: "RAWG" } : null;
}

/** Months that have stories, newest first, as "2026-12". */
export function getArchiveMonths(): { month: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const card of getAllCards()) {
    const month = card.published_at.slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return Array.from(counts, ([month, count]) => ({ month, count })).sort((a, b) => b.month.localeCompare(a.month));
}

import fs from "node:fs";
import path from "node:path";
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

/** Up to `limit` stories to read after `card`: same game first, then same category. */
export function getRelatedCards(card: Card, limit: number): Card[] {
  const others = getAllCards().filter((c) => c.id !== card.id);
  const sameGame = card.game ? others.filter((c) => c.game === card.game) : [];
  const sameCategory = others.filter((c) => c.category === card.category);
  return Array.from(new Set([...sameGame, ...sameCategory, ...others.slice(0, limit)])).slice(0, limit);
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

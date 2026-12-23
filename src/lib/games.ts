import type { Card } from "@/types/card";

export interface GameEntry {
  slug: string;
  label: string;
  cardCount: number;
  latestPublishedAt: string;
}

/** Every game the given stories mention. `cards` must be newest first. */
export function getGameIndex(cards: Card[]): GameEntry[] {
  const bySlug = new Map<string, GameEntry>();
  for (const card of cards) {
    if (!card.game || !card.game_label) continue;
    const existing = bySlug.get(card.game);
    if (existing) existing.cardCount++;
    else
      bySlug.set(card.game, {
        slug: card.game,
        label: card.game_label,
        cardCount: 1,
        latestPublishedAt: card.published_at,
      });
  }
  return Array.from(bySlug.values());
}

/** The most-covered games among the given stories. */
export function getTopGames(cards: Card[], limit: number): GameEntry[] {
  return getGameIndex(cards)
    .sort((a, b) => b.cardCount - a.cardCount)
    .slice(0, limit);
}

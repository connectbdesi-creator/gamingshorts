import type { Card } from "@/types/card";

// What search engines are offered. A short summary of one outlet's report adds little to that report, and Google
// treats many such pages as thin content. Readers still see every story.

/** Outlets that must cover the same news before its page is offered to search engines. */
const MIN_OUTLETS = 2;
/** Stories a section or platform page needs. */
const MIN_LISTED = 3;

export const NOINDEX = { robots: { index: false } };

/** Reviewed, and gathered from more than one outlet. */
export function isStoryIndexable(card: Card): boolean {
  return card.checked && new Set(card.sources.map((s) => s.name)).size >= MIN_OUTLETS;
}

/** A page that only lists stories. */
export function isListIndexable(cards: Card[]): boolean {
  return cards.filter((c) => c.checked).length >= MIN_LISTED;
}

/** A game's page needs reviewed news, plus either a story worth indexing or answers about the game itself. */
export function isGameIndexable(cards: Card[], answers: number): boolean {
  return cards.some(isStoryIndexable) || (cards.some((c) => c.checked) && answers >= 2);
}

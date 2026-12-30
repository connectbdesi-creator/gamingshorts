import type { Card } from "@/types/card";

/**
 * Importance score behind /trending and the brief: how established the
 * reporting outlets are, how many there are, and how recent the story is.
 * hype_signal is left out: only a few early stories have one, so it kept them
 * above newer news.
 */

// Established outlets with dedicated editorial desks and/or official
// platform-holder status weighted highest; smaller, single-topic, or
// regional sites lower. This is a *coverage-breadth* proxy, not a verdict
// on any outlet's writing quality — it's one signal among several, not a
// ranking of the sources themselves.
const SOURCE_QUALITY: Record<string, number> = {
  IGN: 1.0,
  GameSpot: 1.0,
  "PlayStation Blog": 1.0,
  "Xbox Wire": 1.0,
  "Texas Attorney General": 1.0,
  "US Federal Trade Commission": 1.0,
  "US Patent and Trademark Office": 1.0,
  Polygon: 0.95,
  Eurogamer: 0.95,
  "PC Gamer": 0.9,
  Kotaku: 0.9,
  Steam: 0.9,
  "GamesIndustry.biz": 0.9,
  "Rock Paper Shotgun": 0.85,
  VG247: 0.85,
  "GamesRadar+": 0.85,
  "Nintendo Life": 0.8,
  "Push Square": 0.8,
  "Pure Xbox": 0.8,
  GamesBeat: 0.8,
  VGC: 0.8,
  "Game Rant": 0.75,
  TheGamer: 0.75,
  Automaton: 0.7,
  Gematsu: 0.7,
};
const DEFAULT_SOURCE_QUALITY = 0.7;

function sourceQualityScore(card: Card): number {
  if (card.sources.length === 0) return DEFAULT_SOURCE_QUALITY;
  const best = Math.max(...card.sources.map((s) => SOURCE_QUALITY[s.name] ?? DEFAULT_SOURCE_QUALITY));
  // Multiple outlets independently running the same story (already
  // clustered into one card by the ingestion pipeline — see
  // scripts/ingest/dedup.ts) is itself a signal of real significance, not
  // just one outlet's traffic-bait — a small bonus per corroborating
  // source on top of the best individual outlet's quality.
  const corroborationBonus = Math.min(0.15, (card.sources.length - 1) * 0.05);
  return Math.min(1, best + corroborationBonus);
}

// Exponential decay — a card is still clearly "current" within the first
// day and fades over the next couple, rather than a hard cliff at some
// arbitrary age cutoff.
const RECENCY_HALF_LIFE_HOURS = 18;

function recencyScore(card: Card, now: number): number {
  const ageHours = Math.max(0, (now - new Date(card.published_at).getTime()) / (1000 * 60 * 60));
  return Math.pow(0.5, ageHours / RECENCY_HALF_LIFE_HOURS);
}

const WEIGHTS = { sourceQuality: 0.3, recency: 0.7 };

// Beats the largest possible gap in source quality (0.3 x 0.3), and fades with age so the next day's stories pass it.
const LEAD_BONUS = 0.1;

function importance(card: Card, now: number): number {
  const recency = recencyScore(card, now);
  return (
    sourceQualityScore(card) * WEIGHTS.sourceQuality +
    recency * (WEIGHTS.recency + (card.lead ? LEAD_BONUS : 0))
  );
}

/** Most important right now first. Used by /trending. */
export function rankByImportance(cards: Card[], now: number = Date.now()): Card[] {
  return [...cards].sort((a, b) => importance(b, now) - importance(a, now));
}

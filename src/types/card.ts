import type { CategorySlug } from "@/lib/categories";
import type { PlatformSlug } from "@/lib/platforms";

export interface CardSource {
  name: string;
  url: string;
  /** What this report adds, in our own words. At most MAX_NOTE_WORDS words. */
  note?: string;
}

export interface CardImage {
  url: string;
  /** Who made it, and where it's from: "Nexon, via Steam". */
  credit: string;
  /** The page it comes from. */
  credit_url: string;
}

/**
 * One published story. Field names match the JSON in data/cards.json.
 * Published stories are permanent: nothing in the pipeline deletes them.
 */
export interface Card {
  id: string;
  /** Permanent URL key: /news/[slug]. */
  slug: string;
  headline: string;
  /** At most MAX_SUMMARY_WORDS words. */
  summary: string;
  category: CategorySlug;
  platform_tags: PlatformSlug[];
  /** Always at least one. More when several outlets covered the same story. */
  sources: CardSource[];
  /** ISO 8601 */
  published_at: string;
  /** ISO 8601. Set when a published story's facts or outlets change. */
  updated_at?: string;
  /** 0-100, or null when there is no signal. */
  hype_signal: number | null;
  /** Canonical slug from src/lib/game-names.ts, or null if not about one game. */
  game: string | null;
  game_label: string | null;
  /**
   * An official picture (a store page, a press site, the platform holder's own blog) or a freely licensed photo.
   * Needed when RAWG has no picture of the game. Never a news outlet's photo.
   */
  image?: CardImage;
  /** RAWG picture of the game. Added by src/lib/cards.ts, never stored in cards.json. */
  game_image?: string;
  /**
   * True once a reviewer has compared the story with its sources and approved it. Unchecked stories (left over
   * from the old automatic pipeline) are labelled and kept out of search.
   */
  checked: boolean;
  /** The day's biggest story, chosen in review. It goes first on the homepage while it is fresh. */
  lead?: true;
}

/** A drafted story waiting for review (data/pending.json). */
export interface PendingStory {
  card: Card;
  /** The outlets' own headlines, for comparison while reviewing. */
  source_headlines: string[];
  /** Problems that must be fixed before approval. */
  flags: string[];
  created_at: string;
}

export const MAX_SUMMARY_WORDS = 60;
export const MAX_NOTE_WORDS = 30;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

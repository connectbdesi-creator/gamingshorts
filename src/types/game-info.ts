import type { CardImage } from "@/types/card";

/**
 * Best-effort game metadata from RAWG (scripts/ingest/game-info.ts),
 * cached in data/games.json. Every field beyond slug/name/fetched_at is
 * nullable/possibly-empty — RAWG's coverage varies a lot by title, and a
 * missing field here is normal, not an error.
 */
export interface GameInfo {
  slug: string;
  name: string;
  description: string | null;
  background_image: string | null;
  released: string | null;
  developers: string[];
  publishers: string[];
  genres: string[];
  platforms: string[];
  screenshots: string[];
  stores: { name: string; url: string }[];
  /** When RAWG was last asked. Null when RAWG doesn't list the game and all we have is our own correction. */
  fetched_at: string | null;
  /** "2027" or "spring 2027", for a game with no exact date. Then `released` is null. */
  release_window?: string;
  /** The report behind a date we corrected. */
  date_source?: { name: string; url: string };
  /** An official picture, for when RAWG has none. */
  image?: CardImage;
  /** "Early Access", when that is what the date is for. */
  note?: string;
  /** One of the biggest games on the way: shown first on the release calendar and in "Coming up". */
  featured?: boolean;
  /** Later releases: other platforms, or the full game after early access. */
  ports?: GamePort[];
}

export interface GamePort {
  released: string;
  platforms: string[];
  /** "Full release", for a game leaving early access. */
  note?: string;
}

/** A fact RAWG has wrong or late, checked by us: data/release-dates.json. Whatever is set wins over RAWG. */
export interface GameCorrection {
  game: string;
  /** An exact date, or null with a `window` when only that is announced. */
  released?: string | null;
  window?: string;
  platforms?: string[];
  image?: CardImage;
  note?: string;
  featured?: boolean;
  ports?: GamePort[];
  /** RAWG's date is years earlier only because it counts early access. Without this we take it for an older game of the same name. */
  rawg_date_is_early_access?: true;
  source: { name: string; url: string };
}

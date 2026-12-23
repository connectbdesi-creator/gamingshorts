import fs from "node:fs";
import path from "node:path";
import { gameSlug } from "@/lib/game-names";
import type { Card } from "@/types/card";
import type { GameInfo } from "@/types/game-info";

const GAMES_JSON_PATH = path.join(process.cwd(), "data", "games.json");

let cache: GameInfo[] | null = null;

/** RAWG game details written by scripts/ingest/game-info.ts. One entry per slug. */
function getAllGameInfo(): GameInfo[] {
  cache ??= JSON.parse(fs.readFileSync(GAMES_JSON_PATH, "utf8")) as GameInfo[];
  return cache;
}

/** Only names that give the same slug: for the rest, RAWG found a different game with a similar name. */
export function getGameNames(): { slug: string; label: string }[] {
  return getAllGameInfo()
    .filter((g) => gameSlug(g.name) === g.slug)
    .map((g) => ({ slug: g.slug, label: g.name }));
}

export function getGameInfo(slug: string): GameInfo | undefined {
  return getAllGameInfo().find((g) => g.slug === slug);
}

/** RAWG serves a 640px-wide copy of every picture under /media/resize/640/-/. */
export function smallImage(url: string): string {
  return url.replace("media.rawg.io/media/", "media.rawg.io/media/resize/640/-/");
}

/** And a 1280px-wide copy. */
export function largeImage(url: string): string {
  return url.replace(/media\.rawg\.io\/media\/(?:resize\/\d+\/-\/)?/, "media.rawg.io/media/resize/1280/-/");
}

/** RAWG screenshots that don't suit a news story. */
const SKIPPED_IMAGES = ["5983ffe274a237b33e0f0452364fba78", "db2c206e7896ddc846c60f5d315ecfc3"];

export function getGameImages(slug: string): string[] {
  const info = getGameInfo(slug);
  if (!info) return [];
  return [info.background_image, ...info.screenshots]
    .filter((url) => url !== null)
    .filter((url) => !SKIPPED_IMAGES.some((id) => url.includes(id)))
    .map(smallImage);
}

/** RAWG uses 31 December as a stand-in for "sometime this year". */
export function hasPlaceholderDate(released: string): boolean {
  return released.endsWith("-12-31");
}

/** Whether people can have played it. Without a known date, our own stories decide. */
export function isRatable(slug: string, cards: Pick<Card, "category">[]): boolean {
  const released = getGameInfo(slug)?.released;
  const today = new Date().toISOString().slice(0, 10);
  if (released) return hasPlaceholderDate(released) ? released.slice(0, 4) < today.slice(0, 4) : released <= today;
  return cards.some((c) => c.category === "reviews" || c.category === "releases" || c.category === "patches");
}

/** Games not out yet, soonest first. RAWG lists some games twice under different slugs: the first one counts. */
export function getUpcomingGames(now = new Date()): GameInfo[] {
  const today = now.toISOString().slice(0, 10);
  return getAllGameInfo()
    .filter((g) => g.released && g.released >= today)
    .filter((g, i, all) => all.findIndex((other) => other.name === g.name) === i)
    .sort((a, b) => a.released!.localeCompare(b.released!));
}

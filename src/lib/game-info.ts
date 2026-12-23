import fs from "node:fs";
import path from "node:path";
import type { GameInfo } from "@/types/game-info";

const GAMES_JSON_PATH = path.join(process.cwd(), "data", "games.json");

let cache: GameInfo[] | null = null;

/** RAWG game details written by scripts/ingest/game-info.ts. One entry per slug. */
function getAllGameInfo(): GameInfo[] {
  cache ??= JSON.parse(fs.readFileSync(GAMES_JSON_PATH, "utf8")) as GameInfo[];
  return cache;
}

export function getGameInfo(slug: string): GameInfo | undefined {
  return getAllGameInfo().find((g) => g.slug === slug);
}

/** RAWG uses 31 December as a stand-in for "sometime this year". */
export function hasPlaceholderDate(released: string): boolean {
  return released.endsWith("-12-31");
}

/** Games not out yet, soonest first. */
export function getUpcomingGames(now = new Date()): GameInfo[] {
  const today = now.toISOString().slice(0, 10);
  return getAllGameInfo()
    .filter((g) => g.released && g.released >= today)
    .sort((a, b) => a.released!.localeCompare(b.released!));
}

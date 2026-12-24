import fs from "node:fs";
import path from "node:path";
import { gameSlug } from "@/lib/game-names";
import type { Card } from "@/types/card";
import type { GameCorrection, GameInfo } from "@/types/game-info";

function readData<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", file), "utf8")) as T;
}

/** RAWG uses 31 December as a stand-in for "sometime this year". */
function withoutPlaceholderDate(info: GameInfo): GameInfo {
  return info.released?.endsWith("-12-31") ? { ...info, released: null, release_window: info.released.slice(0, 4) } : info;
}

function blankGame(name: string): GameInfo {
  return {
    slug: gameSlug(name),
    name,
    description: null,
    background_image: null,
    released: null,
    developers: [],
    publishers: [],
    genres: [],
    platforms: [],
    screenshots: [],
    stores: [],
    fetched_at: null,
  };
}

/** Adds the platforms of later versions that are out by now. */
function withReleasedPorts(info: GameInfo, now: Date): GameInfo {
  const out = (info.ports ?? []).filter((port) => hasDatePassed(port.released, now)).flatMap((port) => port.platforms);
  return out.length > 0 ? { ...info, platforms: [...new Set([...info.platforms, ...out])] } : info;
}

/** Whether a release date (YYYY-MM-DD) is today or earlier. */
export function hasDatePassed(date: string, now = new Date()): boolean {
  return date <= now.toISOString().slice(0, 10);
}

/** RAWG details with our own corrections on top. */
export function mergeCorrections(games: GameInfo[], corrections: GameCorrection[], now = new Date()): GameInfo[] {
  const merged = new Map(games.map((g) => [g.slug, withoutPlaceholderDate(g)]));
  for (const { game, released, window, platforms, source, ...extras } of corrections) {
    const slug = gameSlug(game);
    const info = merged.get(slug) ?? blankGame(game);
    merged.set(slug, {
      ...info,
      ...extras,
      ...(released !== undefined || window ? { released: released ?? null, release_window: window, date_source: source } : {}),
      ...(platforms ? { platforms } : {}),
    });
  }
  return Array.from(merged.values(), (info) => withReleasedPorts(info, now));
}

let cache: GameInfo[] | null = null;

function getAllGameInfo(): GameInfo[] {
  cache ??= mergeCorrections(readData<GameInfo[]>("games.json"), readData<GameCorrection[]>("release-dates.json"));
  return cache;
}

export function getGameNames(): { slug: string; label: string }[] {
  return getAllGameInfo().map((g) => ({ slug: g.slug, label: g.name }));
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

/** Whether a game is out, or null when we have no date for it. */
export function isOut(info: GameInfo, now = new Date()): boolean | null {
  if (info.released) return hasDatePassed(info.released, now);
  if (info.release_window) return info.release_window.slice(-4) < now.toISOString().slice(0, 4);
  return null;
}

/** Whether people can have played it. Without a known date, our own stories decide. */
export function isRatable(slug: string, cards: Pick<Card, "category">[]): boolean {
  const info = getGameInfo(slug);
  const out = info ? isOut(info) : null;
  if (out !== null) return out;
  return cards.some((c) => c.category === "reviews" || c.category === "releases" || c.category === "patches");
}

export type DatedGame = GameInfo & { released: string };

/** Games out today or later, soonest first. */
export function getUpcomingGames(now = new Date()): DatedGame[] {
  const today = now.toISOString().slice(0, 10);
  return getAllGameInfo()
    .filter((g): g is DatedGame => g.released !== null && g.released >= today)
    .sort((a, b) => a.released.localeCompare(b.released));
}

/** The biggest games on the way: dated ones first, soonest first. */
export function getFeaturedGames(now = new Date()): GameInfo[] {
  return [...getUpcomingGames(now), ...getUndatedGames()].filter((g) => g.featured);
}

/** Games already out, or out sooner elsewhere, that reach another platform later. */
export function getUpcomingPorts(now = new Date()): DatedGame[] {
  const today = now.toISOString().slice(0, 10);
  return getAllGameInfo().flatMap((g) => (g.ports ?? []).filter((p) => p.released >= today).map((port) => ({ ...g, ...port })));
}

/** Games announced for a year or season, with no exact date. */
export function getUndatedGames(): GameInfo[] {
  return getAllGameInfo().filter((g) => g.release_window && isOut(g) === false);
}

import { fetchGameInfo } from "../game-info";
import { clusterAndBuildCards } from "./cluster";
import { MAX_SEEN, PENDING_MAX_AGE_HOURS } from "./constants";
import { updateEventDetection, type EventDetectionState } from "./event-detection";
import {
  CARDS_PATH,
  GAMES_PATH,
  LOG_PATH,
  META_PATH,
  PENDING_PATH,
  SEEN_PATH,
  readJson,
  writeJson,
} from "./io";
import type { Draft, SkippedLogEntry } from "./types";
import { isWithinHours } from "@/lib/format";
import type { Card, PendingStory } from "@/types/card";
import type { GameInfo } from "@/types/game-info";

const REFRESH_HOURS = 7 * 24;
/** Each game takes three requests to RAWG. */
const MAX_REFRESHED = 25;

/** Looks up games we have no RAWG details for yet, and refreshes games that aren't out. */
async function updateGameInfo(cards: Card[]) {
  if (!process.env.RAWG_API_KEY) return;
  const games = readJson<GameInfo[]>(GAMES_PATH, []);
  const known = new Set(games.map((g) => g.slug));

  for (const { game, game_label } of cards) {
    if (!game || !game_label || known.has(game)) continue;
    known.add(game);
    const info = await fetchGameInfo(game, game_label);
    if (info) games.push(info);
  }

  // Release dates move, so games that aren't out get asked about again, those waiting longest first.
  const today = new Date().toISOString().slice(0, 10);
  const stale = games
    .filter((g) => (!g.released || g.released >= today) && !isWithinHours(g.fetched_at ?? "", REFRESH_HOURS))
    .sort((a, b) => (a.fetched_at ?? "").localeCompare(b.fetched_at ?? ""))
    .slice(0, MAX_REFRESHED);
  for (const old of stale) {
    const info = await fetchGameInfo(old.slug, old.name);
    // An older game can share the name, as Fable does: this one wasn't out when we last looked.
    const isSame = info && (!info.released || info.released >= (old.fetched_at ?? "").slice(0, 10));
    // Without an answer, try again in a week instead of on every run.
    games[games.indexOf(old)] = isSame ? info : { ...old, fetched_at: new Date().toISOString() };
  }
  writeJson(GAMES_PATH, games);
}

/**
 * Last step of a run: turns drafts into stories waiting for review and saves
 * every data file. Nothing here publishes. Only scripts/review.ts adds stories
 * to cards.json.
 */
export async function finishRun(run: {
  drafts: Draft[];
  skipped: SkippedLogEntry[];
  /** Links already handled, oldest first, including this run's. */
  seen: Set<string>;
  candidateCount: number;
}): Promise<void> {
  const cards = readJson<Card[]>(CARDS_PATH, []);
  const pending = readJson<PendingStory[]>(PENDING_PATH, []).filter((s) =>
    isWithinHours(s.created_at, PENDING_MAX_AGE_HOURS)
  );

  const known = [...cards, ...pending.map((s) => s.card)];
  const knownIds = new Set(known.map((c) => c.id));
  const { newStories, mergedClustersLog } = await clusterAndBuildCards(run.drafts, known);
  const added = newStories.filter((s) => !knownIds.has(s.card.id));

  writeJson(CARDS_PATH, cards);
  writeJson(PENDING_PATH, [...added, ...pending]);
  writeJson(SEEN_PATH, Array.from(run.seen).slice(-MAX_SEEN));

  const { recentCandidateCounts, denseModeUntil } = updateEventDetection(
    readJson<EventDetectionState>(META_PATH, {}),
    run.candidateCount,
    new Date()
  );
  writeJson(META_PATH, {
    lastRunAt: new Date().toISOString(),
    recentCandidateCounts,
    ...(denseModeUntil ? { denseModeUntil } : {}),
  });

  await updateGameInfo(added.map((s) => s.card));

  writeJson(LOG_PATH, {
    generatedAt: new Date().toISOString(),
    candidatesConsidered: run.candidateCount,
    queued: added.length,
    skipped: run.skipped,
    mergedClusters: mergedClustersLog,
  });
  console.log(`\n${added.length} new stories queued for review, ${added.length + pending.length} waiting in total.`);
}

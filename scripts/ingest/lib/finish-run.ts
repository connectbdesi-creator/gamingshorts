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

/** Looks up games we have no RAWG details for yet. */
async function fetchNewGameInfo(cards: Card[]) {
  const games = readJson<GameInfo[]>(GAMES_PATH, []);
  const known = new Set(games.map((g) => g.slug));

  for (const { game, game_label } of cards) {
    if (!game || !game_label || known.has(game)) continue;
    known.add(game);
    const info = await fetchGameInfo(game, game_label);
    if (info) games.push(info);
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

  await fetchNewGameInfo(added.map((s) => s.card));

  writeJson(LOG_PATH, {
    generatedAt: new Date().toISOString(),
    candidatesConsidered: run.candidateCount,
    queued: added.length,
    skipped: run.skipped,
    mergedClusters: mergedClustersLog,
  });
  console.log(`\n${added.length} new stories queued for review, ${added.length + pending.length} waiting in total.`);
}

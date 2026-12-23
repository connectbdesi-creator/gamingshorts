"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api, useSession } from "@/lib/community";
import type { PageStats, PageVote } from "@/types/community";

// Votes and comment counts of every story and game, loaded once per visit and shared by all lists.
type StatsByPage = Record<string, PageStats>;
type VotesByPage = Record<string, 1 | -1 | 0>;

interface Discussion {
  stats: StatsByPage;
  votes: VotesByPage;
}

const NO_STATS: PageStats = { score: 0, comments: 0, ratings: 0, stars: 0 };
const EMPTY: Discussion = { stats: {}, votes: {} };
let discussion = EMPTY;
let statsRequest: Promise<void> | null = null;
let votesOf: number | null = null;
const listeners = new Set<() => void>();

function update(next: Partial<Discussion>) {
  discussion = { ...discussion, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Without the API there is nothing to count: every page keeps zero. */
function loadStats(): Promise<void> {
  statsRequest ??= api<{ stats: StatsByPage }>("/stats")
    .then(({ stats }) => update({ stats: { ...stats, ...discussion.stats } }))
    .catch(() => {});
  return statsRequest;
}

function loadVotes(memberId: number) {
  if (votesOf === memberId) return;
  votesOf = memberId;
  api<{ votes: VotesByPage }>("/me/votes")
    .then(({ votes }) => update({ votes }))
    .catch(() => {});
}

/** For sorting: a copy that doesn't move while someone is reading the list. */
export async function getStatsSnapshot(): Promise<StatsByPage> {
  await loadStats();
  return discussion.stats;
}

/** After loading a page's own comments, which are newer than the shared counts. */
export function setCounts(page: string, counts: Omit<PageStats, "score">) {
  const current = discussion.stats[page] ?? NO_STATS;
  if (current.comments === counts.comments && current.ratings === counts.ratings && current.stars === counts.stars) return;
  update({ stats: { ...discussion.stats, [page]: { ...current, ...counts } } });
}

/** `page` is a path: "/news/…" or "/game/…". */
export function useDiscussion(page: string) {
  const { me } = useSession({ onlyIfReturning: true });
  const { stats, votes } = useSyncExternalStore(subscribe, () => discussion, () => EMPTY);
  const memberId = me?.id;
  const myVote = memberId ? (votes[page] ?? 0) : 0;

  useEffect(() => {
    void loadStats();
    if (memberId) loadVotes(memberId);
  }, [memberId]);

  async function vote(value: 1 | -1) {
    const { myVote: newVote, ...counts } = await api<PageVote>("/vote", { page, value: myVote === value ? 0 : value });
    update({
      stats: { ...discussion.stats, [page]: counts },
      votes: { ...discussion.votes, [page]: newVote },
    });
  }

  return { ...(stats[page] ?? NO_STATS), me, myVote, vote };
}

"use client";

import { useSyncExternalStore } from "react";
import { api, setMe, useSession } from "@/lib/community";
import type { FollowedGame, Me } from "@/types/community";

// Members' followed games live in their account; everyone else's stay in this browser.
const KEY = "followed-games";
const NONE: FollowedGame[] = [];
const listeners = new Set<() => void>();
let lastRaw: string | null = null;
let lastValue = NONE;

function read(): FollowedGame[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage is blocked: behave as if nothing is followed.
  }
  if (raw === lastRaw) return lastValue;
  lastRaw = raw;
  try {
    lastValue = raw ? (JSON.parse(raw) as FollowedGame[]) : NONE;
  } catch {
    lastValue = NONE;
  }
  return lastValue;
}

function write(games: FollowedGame[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function toggled(games: FollowedGame[], game: FollowedGame): FollowedGame[] {
  return games.some((g) => g.slug === game.slug)
    ? games.filter((g) => g.slug !== game.slug)
    : [...games, { slug: game.slug, label: game.label }];
}

function saveToAccount(slug: string, on: boolean) {
  return api<{ games: FollowedGame[] }>("/me/games", { slug, on });
}

/** On signing in: moves the games followed in this browser to the account. */
export async function moveGamesToAccount(me: Me) {
  const known = new Set(me.games.map((g) => g.slug));
  const failed: FollowedGame[] = [];
  let games = me.games;
  for (const game of read().filter((g) => !known.has(g.slug))) {
    try {
      games = (await saveToAccount(game.slug, true)).games;
    } catch {
      failed.push(game);
    }
  }
  write(failed);
  setMe({ ...me, games });
}

export function useFollowedGames() {
  const { me } = useSession({ onlyIfReturning: true });
  const local = useSyncExternalStore(subscribe, read, () => NONE);
  const games = me ? me.games : local;

  function toggle(game: FollowedGame) {
    const next = toggled(games, game);
    if (!me) return write(next);
    // Shown at once, and put back if saving fails.
    setMe({ ...me, games: next });
    saveToAccount(game.slug, next.length > games.length).catch(() => setMe(me));
  }

  return { games, toggle };
}

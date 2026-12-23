"use client";

import { useSyncExternalStore } from "react";
import { api, setMe, useSession } from "@/lib/community";
import { createStoredValue } from "@/lib/stored-value";
import type { FollowedGame, Me } from "@/types/community";

// Members' followed games live in their account; everyone else's stay in this browser.
const NONE: FollowedGame[] = [];
const { read, write, subscribe, readEmpty } = createStoredValue("followed-games", NONE);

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
  const local = useSyncExternalStore(subscribe, read, readEmpty);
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

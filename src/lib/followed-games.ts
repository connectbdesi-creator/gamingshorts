"use client";

import { useMemo, useSyncExternalStore } from "react";
import { api, setMe, useSession } from "@/lib/community";
import { createStoredValue } from "@/lib/stored-value";
import type { FollowedGame, Me } from "@/types/community";

// Members' followed games live in their account, except games without a page on the site: their account can't
// hold those, since profiles are public and the title is whatever was typed. Those, and everyone else's, stay in this browser.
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
  const saved = me?.games;
  const games = useMemo(
    () => (saved ? [...saved, ...local.filter((g) => !saved.some((other) => other.slug === g.slug))] : local),
    [saved, local]
  );

  function toggle(game: FollowedGame) {
    const inBrowser = local.some((g) => g.slug === game.slug);
    if (inBrowser) write(toggled(local, game));
    if (!me) {
      if (!inBrowser) write(toggled(local, game));
      return;
    }
    const inAccount = me.games.some((g) => g.slug === game.slug);
    if (inBrowser && !inAccount) return;
    // Shown at once, and put back if saving fails.
    setMe({ ...me, games: toggled(me.games, game) });
    saveToAccount(game.slug, !inAccount).catch(() => {
      setMe(me);
      if (!inAccount) write([...read(), { slug: game.slug, label: game.label }]);
    });
  }

  return { games, toggle };
}

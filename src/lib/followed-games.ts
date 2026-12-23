"use client";

import { useSyncExternalStore } from "react";

export interface FollowedGame {
  slug: string;
  label: string;
}

// Kept in this browser only: no account, nothing sent anywhere.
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

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFollowedGames() {
  const games = useSyncExternalStore(subscribe, read, () => NONE);

  function toggle(game: FollowedGame) {
    const next = games.some((g) => g.slug === game.slug)
      ? games.filter((g) => g.slug !== game.slug)
      : [...games, { slug: game.slug, label: game.label }];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      return;
    }
    listeners.forEach((listener) => listener());
  }

  return { games, toggle };
}

"use client";

import { useState } from "react";
import { FIELD } from "@/components/community/styles";
import { FollowButton } from "@/components/games/follow-button";
import { useFollowedGames } from "@/lib/followed-games";
import { expandAbbreviations, gameLabel, gameSlug, kebabCase } from "@/lib/game-names";
import type { FollowedGame } from "@/types/community";

const RESULTS_SHOWN = 8;
const MAX_TITLE = 80;

/** Games whose name has these words, those that start with them first. */
function findGames(all: FollowedGame[], query: string): FollowedGame[] {
  const wanted = [gameSlug(query), kebabCase(expandAbbreviations(query))];
  const position = (game: FollowedGame) => {
    // A dash in front, so only the start of a word counts.
    const names = [`-${game.slug}`, `-${kebabCase(game.label)}`];
    const found = names.flatMap((name) => wanted.map((w) => name.indexOf(`-${w}`))).filter((i) => i >= 0);
    return found.length > 0 ? Math.min(...found) : -1;
  };
  return all
    .map((game) => ({ game, at: position(game) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => Number(a.at > 0) - Number(b.at > 0))
    .map(({ game }) => game);
}

/** Finds any game to follow. One we don't know yet can be added by its title. */
export function GameSearch() {
  const { games: followed } = useFollowedGames();
  const [all, setAll] = useState<FollowedGame[] | null>(null);
  const [query, setQuery] = useState("");

  function load() {
    if (all) return;
    fetch("/games.json")
      .then((res) => (res.ok ? (res.json() as Promise<FollowedGame[]>) : []))
      // Offline: a game can still be added by its title.
      .catch(() => [])
      .then(setAll);
  }

  const title = query.trim().replace(/\s+/g, " ");
  const slug = gameSlug(title);
  const searching = slug.length >= 2;
  const found = searching && all ? findGames(all, title) : [];
  const typed: FollowedGame = { slug, label: gameLabel(title) };
  const known = found.some((g) => g.slug === slug);
  const typedIsFollowed = followed.some((g) => g.slug === slug);

  return (
    <div>
      <input
        type="search"
        aria-label="Find a game to follow"
        placeholder="Find another game…"
        value={query}
        maxLength={MAX_TITLE}
        onFocus={load}
        onChange={(e) => {
          load();
          setQuery(e.target.value);
        }}
        className={FIELD}
      />
      {searching && all && (
        <div aria-live="polite" className="mt-3">
          <div className="flex flex-wrap gap-2">
            {found.slice(0, RESULTS_SHOWN).map((game) => (
              <FollowButton key={game.slug} game={game} showName />
            ))}
            {!known && <FollowButton key="typed" game={typed} showName />}
          </div>
          {!known && (
            <p className="mt-2 text-sm text-foreground-muted">
              {typedIsFollowed
                ? `Added. We'll look out for news about ${typed.label}.`
                : found.length > 0
                  ? "Not the one? Type its full title and add it."
                  : "We haven't covered this one yet. Add it with its full title, and you'll hear about it when we do."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

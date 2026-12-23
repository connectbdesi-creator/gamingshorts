"use client";

import { FollowButton } from "@/components/games/follow-button";
import { GameSearch } from "@/components/games/game-search";
import { useFollowedGames } from "@/lib/followed-games";
import type { FollowedGame } from "@/types/community";

/** The reader's games, then ones they might like, to follow or unfollow, and a search for any other. */
export function GamePicker({ suggestions }: { suggestions: FollowedGame[] }) {
  const { games } = useFollowedGames();
  const followed = new Set(games.map((g) => g.slug));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
      {[...games, ...suggestions.filter((g) => !followed.has(g.slug))].map((game) => (
        <FollowButton key={game.slug} game={game} showName />
      ))}
      </div>
      <GameSearch />
    </div>
  );
}

"use client";

import { Check, Plus } from "lucide-react";
import { useFollowedGames } from "@/lib/followed-games";
import { cn } from "@/lib/utils";
import type { FollowedGame } from "@/types/community";

export function FollowButton({ game, showName = false }: { game: FollowedGame; showName?: boolean }) {
  const { games, toggle } = useFollowedGames();
  const following = games.some((g) => g.slug === game.slug);
  const Icon = following ? Check : Plus;

  return (
    <button
      type="button"
      aria-pressed={following}
      aria-label={following ? `Unfollow ${game.label}` : `Follow ${game.label}`}
      onClick={() => toggle(game)}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-chip border px-3 text-sm font-semibold transition-colors",
        following
          ? "border-accent bg-accent text-accent-foreground hover:bg-accent-hover"
          : "border-border bg-surface text-foreground hover:border-accent"
      )}
    >
      <Icon className="size-4" />
      {showName ? game.label : following ? "Following" : "Follow"}
    </button>
  );
}

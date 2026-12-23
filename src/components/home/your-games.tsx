"use client";

import Link from "next/link";
import { RelativeTime } from "@/components/format/relative-time";
import { FollowButton } from "@/components/games/follow-button";
import { useFollowedGames } from "@/lib/followed-games";
import type { Card } from "@/types/card";
import type { FollowedGame } from "@/types/community";

export type GameStory = Pick<Card, "slug" | "headline" | "published_at" | "game">;

const STORIES_SHOWN = 6;

/** Stories about the games this reader follows, or an invitation to pick some. */
export function YourGames({ stories, suggestions }: { stories: GameStory[]; suggestions: FollowedGame[] }) {
  const { games } = useFollowedGames();
  const followed = new Set(games.map((g) => g.slug));
  const mine = stories.filter((s) => s.game && followed.has(s.game)).slice(0, STORIES_SHOWN);
  const choices = [...games, ...suggestions.filter((g) => !followed.has(g.slug))];

  return (
    <section aria-labelledby="your-games">
      <h2 id="your-games" className="headline text-2xl text-foreground">Your games</h2>
      <p className="mt-1 text-sm text-foreground-muted">
        {games.length === 0
          ? "Follow a game and its stories show up here. No account needed."
          : mine.length === 0
            ? "No stories about your games yet. We'll list them here when there are."
            : "The latest on the games you follow."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {choices.map((game) => (
          <FollowButton key={game.slug} game={game} showName />
        ))}
      </div>
      {mine.length > 0 && (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {mine.map((story) => (
            <li key={story.slug}>
              <Link
                href={`/news/${story.slug}`}
                prefetch={false}
                className="flex items-baseline justify-between gap-4 py-3 text-foreground hover:text-accent"
              >
                <span className="font-semibold">{story.headline}</span>
                <span className="shrink-0 text-xs text-foreground-subtle">
                  <RelativeTime dateStr={story.published_at} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

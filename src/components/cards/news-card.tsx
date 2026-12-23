import { Flame } from "lucide-react";
import Link from "next/link";
import { CategoryBadge } from "@/components/cards/category-badge";
import { GameBadge } from "@/components/games/game-badge";
import { RelativeTime } from "@/components/format/relative-time";
import { StoryArt } from "@/components/media/story-art";
import { ShareMenu } from "@/components/share/share-menu";
import { formatSourceNames } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

export function NewsCard({
  card,
  className,
  onOpen,
}: {
  card: Card;
  className?: string;
  /** When provided, opens the full-screen swipe reader instead of navigating. */
  onOpen?: (card: Card) => void;
}) {
  return (
    <article
      className={cn(
        "group mb-4 break-inside-avoid overflow-hidden rounded-card border border-border bg-surface transition-colors hover:border-accent/50",
        className
      )}
    >
      <Link
        href={`/news/${card.slug}`}
        prefetch={false}
        onClick={
          onOpen
            ? (e) => {
                e.preventDefault();
                onOpen(card);
              }
            : undefined
        }
        className="block"
      >
        <div className="relative">
          <StoryArt card={card} className="aspect-[16/9] w-full" />
          <div className="absolute left-3 top-3 flex items-center gap-2">
            <CategoryBadge category={card.category} />
          </div>
          {card.hype_signal !== null && card.hype_signal >= 80 && (
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-chip bg-black/60 px-2 py-1 text-xs font-semibold text-orange-300 backdrop-blur">
              <Flame className="size-3.5" />
              {card.hype_signal}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 px-4 pt-4">
          <h2 className="line-clamp-3 text-base font-semibold leading-snug text-foreground">
            {card.headline}
          </h2>
          <p className="line-clamp-3 text-sm leading-relaxed text-foreground-muted">
            {card.summary}
          </p>
          <span className="truncate text-xs text-foreground-subtle">
            {formatSourceNames(card.sources)} · <RelativeTime dateStr={card.published_at} />
          </span>
        </div>
      </Link>

      {card.game && card.game_label && (
        <div className="px-4 pt-2">
          <GameBadge slug={card.game} label={card.game_label} />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 px-4 py-3 text-foreground-subtle">
        <a
          href={card.sources[0].url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-accent hover:text-accent-hover"
        >
          Read full story →
        </a>
        <ShareMenu url={`${getSiteUrl()}/news/${card.slug}`} title={card.headline} />
      </div>
    </article>
  );
}

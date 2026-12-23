import Link from "next/link";
import { StoryMeta } from "@/components/cards/story-meta";
import { PageActions } from "@/components/community/page-actions";
import { StoryArt } from "@/components/media/story-art";
import type { Card } from "@/types/card";

export function NewsCard({
  card,
  onOpen,
}: {
  card: Card;
  /** When provided, opens the full-screen swipe reader instead of navigating. */
  onOpen?: (card: Card) => void;
}) {
  return (
    <article>
      <Link
        href={`/news/${card.slug}`}
        prefetch={false}
        onClick={
          onOpen
            ? (e) => {
                // Leave "open in a new tab" clicks to the browser.
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpen(card);
              }
            : undefined
        }
        className="group flex gap-4 sm:block"
      >
        <StoryArt card={card} className="aspect-square w-28 shrink-0 self-start rounded-card sm:aspect-[16/9] sm:w-full" />
        <div className="min-w-0 sm:mt-3">
          <h2 className="headline line-clamp-3 text-xl text-foreground group-hover:text-accent">{card.headline}</h2>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-foreground-muted">{card.summary}</p>
          <StoryMeta card={card} className="mt-2" />
        </div>
      </Link>
      <PageActions page={`/news/${card.slug}`} className="mt-1" />
    </article>
  );
}

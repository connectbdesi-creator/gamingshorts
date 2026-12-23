import Link from "next/link";
import type { Card } from "@/types/card";

/** Plain headline links: cheap enough to list hundreds of older stories. */
export function StoryList({ cards }: { cards: Card[] }) {
  if (cards.length === 0) return null;

  return (
    <ul className="flex flex-col divide-y divide-border">
      {cards.map((card) => (
        <li key={card.id} className="flex items-baseline gap-4 py-1.5 text-sm">
          <time dateTime={card.published_at} className="w-14 shrink-0 text-foreground-subtle">
            {new Date(card.published_at).toLocaleDateString("en-US", {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            })}
          </time>
          <Link href={`/news/${card.slug}`} prefetch={false} className="py-1 text-foreground hover:text-accent">
            {card.headline}
          </Link>
        </li>
      ))}
    </ul>
  );
}

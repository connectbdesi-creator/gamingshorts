import { NewsCard } from "@/components/cards/news-card";
import { SponsoredCard } from "@/components/cards/sponsored-card";
import { PictureCredit } from "@/components/media/picture-credit";
import { ACTIVE_SPONSORED_CARDS, SPONSORED_CARD_INTERVAL } from "@/lib/sponsors";
import type { Card } from "@/types/card";

export function CardGrid({
  cards,
  onOpen,
}: {
  cards: Card[];
  onOpen?: (card: Card) => void;
}) {
  if (cards.length === 0) {
    return (
      <p className="py-6 text-foreground-muted">
        No stories here yet.
      </p>
    );
  }

  // Interleaves one sponsored card after every Nth organic card (CLAUDE.md's
  // native ad card requirement) — a no-op while ACTIVE_SPONSORED_CARDS is
  // empty (see src/lib/sponsors.ts), so the grid renders exactly as before
  // until a real sponsor is configured.
  const elements: React.ReactNode[] = [];
  let sponsorIndex = 0;
  cards.forEach((card, index) => {
    elements.push(<NewsCard key={card.id} card={card} onOpen={onOpen} />);

    const isIntervalPoint = (index + 1) % SPONSORED_CARD_INTERVAL === 0;
    if (isIntervalPoint && ACTIVE_SPONSORED_CARDS.length > 0) {
      const sponsor = ACTIVE_SPONSORED_CARDS[sponsorIndex % ACTIVE_SPONSORED_CARDS.length];
      elements.push(<SponsoredCard key={`sponsor-${sponsor.id}-${index}`} sponsor={sponsor} />);
      sponsorIndex++;
    }
  });

  return (
    <div>
      <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">{elements}</div>
      {cards.some((c) => c.game_image) && <PictureCredit className="mt-6" />}
    </div>
  );
}

import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

const LINK = "underline hover:text-foreground";

/** Who a story's picture belongs to. Shown wherever one story fills the page. */
export function PictureCredit({ card, className }: { card: Pick<Card, "image" | "game_image">; className?: string }) {
  if (!card.image && !card.game_image) return null;
  const { credit, credit_url } = card.image ?? { credit: "RAWG", credit_url: "https://rawg.io/" };
  return (
    <p className={cn("text-xs text-foreground-subtle", className)}>
      Picture: <a href={credit_url} target="_blank" rel="noopener" className={LINK}>{credit}</a>
    </p>
  );
}

/** For lists. RAWG's terms ask for a link on every page that shows its pictures or data. */
export function PicturesCredit({ cards, className }: { cards: Card[]; className?: string }) {
  const rawg = cards.some((c) => c.game_image);
  const own = cards.some((c) => c.image);
  if (!rawg && !own) return null;
  return (
    <p className={cn("text-xs text-foreground-subtle", className)}>
      Pictures:{" "}
      {rawg && <a href="https://rawg.io/" target="_blank" rel="noopener" className={LINK}>RAWG</a>}
      {rawg && own && " and "}
      {own && "the owners credited on each story"}
    </p>
  );
}

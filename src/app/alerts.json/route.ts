import { getCheckedCards } from "@/lib/cards";
import { rankByImportance } from "@/lib/scoring";
import type { AlertStory } from "@/types/alerts";

export const dynamic = "force-static";

/** Far more than one day's stories, so none is missed. */
const STORIES = 80;

/** The newest stories, most important first. worker/alerts.ts compares it with what it has announced. */
export function GET() {
  const stories: AlertStory[] = rankByImportance(getCheckedCards().slice(0, STORIES)).map((card) => ({
    id: card.id,
    slug: card.slug,
    headline: card.category === "leaks" ? `Unconfirmed: ${card.headline}` : card.headline,
    game: card.game,
    gameLabel: card.game_label,
  }));
  return Response.json(stories);
}

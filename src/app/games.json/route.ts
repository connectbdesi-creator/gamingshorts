import { getAllCards } from "@/lib/cards";
import { getGameNames } from "@/lib/game-info";
import { getGameIndex } from "@/lib/games";
import type { FollowedGame } from "@/types/community";

export const dynamic = "force-static";

/** Every game we know, those in the news first, for the search in components/games/game-search.tsx. */
export function GET() {
  const games = new Map<string, FollowedGame>();
  for (const { slug, label } of [...getGameIndex(getAllCards()), ...getGameNames()]) {
    if (!games.has(slug)) games.set(slug, { slug, label });
  }
  return Response.json([...games.values()]);
}

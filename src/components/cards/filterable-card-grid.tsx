"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CardGrid } from "@/components/cards/card-grid";
import {
  CategoryDropdown,
  type CategoryFilterValue,
} from "@/components/filters/category-dropdown";
import { GameDropdown, type GameFilterValue } from "@/components/filters/game-dropdown";
import { PlatformDropdown } from "@/components/filters/platform-dropdown";
import { SearchInput } from "@/components/filters/search-input";
import { SegmentedControl } from "@/components/filters/segmented-control";
import { getStatsSnapshot } from "@/lib/discussion";
import { formatSourceNames } from "@/lib/format";
import { getTopGames } from "@/lib/games";
import type { PlatformSlug } from "@/lib/platforms";
import type { Card } from "@/types/card";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "latest", label: "Latest" },
  { value: "discussed", label: "Most discussed" },
  { value: "top", label: "Top" },
] as const;
type Sort = (typeof SORTS)[number]["value"];
type Stats = Awaited<ReturnType<typeof getStatsSnapshot>>;

/** `cards` come newest first, and stay in that order where the counts are equal. */
function sortCards(cards: Card[], sort: Sort, stats: Stats): Card[] {
  if (sort === "latest") return cards;
  const [first, second] = sort === "top" ? (["score", "comments"] as const) : (["comments", "score"] as const);
  const count = (card: Card, key: "score" | "comments") => stats[`/news/${card.slug}`]?.[key] ?? 0;
  return cards.toSorted((a, b) => count(b, first) - count(a, first) || count(b, second) - count(a, second));
}

// Loaded only when a card is opened, to keep the first page load small.
const SwipeReader = dynamic(
  () => import("@/components/reader/swipe-reader").then((mod) => mod.SwipeReader),
  { ssr: false }
);

/**
 * Client-side grid + filter + reader orchestrator used by the homepage,
 * and the category pages. Category/platform/game filtering and
 * search all happen in-memory (no navigation) so they stay instant; opening
 * a card pushes a real history entry for its permanent /news/[slug] URL so
 * the browser back button and shared links both behave correctly, without a
 * full page navigation or data refetch.
 */
export function FilterableCardGrid({
  cards,
  columns,
  showCategoryTabs = false,
  showPlatformFilter = true,
  showGameFilter = showPlatformFilter,
}: {
  cards: Card[];
  columns?: 2 | 3;
  showCategoryTabs?: boolean;
  showPlatformFilter?: boolean;
  showGameFilter?: boolean;
}) {
  const [category, setCategory] = useState<CategoryFilterValue>("all");
  const [platforms, setPlatforms] = useState<Set<PlatformSlug>>(new Set());
  const [game, setGame] = useState<GameFilterValue>("all");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [order, setOrder] = useState<{ sort: Sort; stats: Stats }>({ sort: "latest", stats: {} });

  const games = useMemo(() => getTopGames(cards, 10), [cards]);

  const filteredCards = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matching = cards.filter((card) => {
      if (category !== "all" && card.category !== category) return false;
      if (platforms.size > 0 && !card.platform_tags.some((p) => platforms.has(p))) return false;
      if (game !== "all" && card.game !== game) return false;
      if (query) {
        const haystack = `${card.headline} ${card.summary} ${card.game_label ?? ""} ${formatSourceNames(card.sources)}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    return sortCards(matching, order.sort, order.stats);
  }, [cards, category, platforms, game, search, order]);

  async function changeSort(sort: Sort) {
    setOrder({ sort, stats: await getStatsSnapshot() });
    setShown(PAGE_SIZE);
  }

  function togglePlatform(platform: PlatformSlug) {
    setPlatforms((prev) => {
      const next = new Set(prev);
      if (next.has(platform)) next.delete(platform);
      else next.add(platform);
      return next;
    });
  }

  function clearPlatforms() {
    setPlatforms(new Set());
  }

  function openCard(card: Card) {
    const index = filteredCards.findIndex((c) => c.id === card.id);
    if (index === -1) return;
    setOpenIndex(index);
    window.history.pushState({ reader: true }, "", `/news/${card.slug}`);
  }

  function closeReader() {
    window.history.back();
  }

  function syncUrlToIndex(index: number) {
    const card = filteredCards[index];
    if (card) window.history.replaceState({ reader: true }, "", `/news/${card.slug}`);
  }

  useEffect(() => {
    if (openIndex === null) return;
    function onPopState() {
      setOpenIndex(null);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [openIndex]);

  if (cards.length === 0) return <CardGrid cards={cards} />;

  return (
    <div className="flex flex-col gap-4">
      {cards.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl label="Sort stories" options={SORTS} value={order.sort} onChange={changeSort} />
          {showCategoryTabs && <CategoryDropdown value={category} onChange={setCategory} />}
          {showPlatformFilter && (
            <PlatformDropdown
              selected={platforms}
              onToggle={togglePlatform}
              onClear={clearPlatforms}
            />
          )}
          {showGameFilter && games.length > 0 && (
            <GameDropdown games={games} value={game} onChange={setGame} />
          )}
          {showGameFilter && <SearchInput value={search} onChange={setSearch} />}
        </div>
      )}
      <CardGrid cards={filteredCards.slice(0, shown)} columns={columns} onOpen={openCard} />

      {filteredCards.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE_SIZE)}
          className="mt-4 min-h-11 self-center rounded-chip border border-border bg-surface px-6 text-sm font-bold text-foreground transition-colors hover:border-accent"
        >
          Show more stories
        </button>
      )}

      {openIndex !== null && (
        <SwipeReader
          cards={filteredCards}
          initialIndex={openIndex}
          onClose={closeReader}
          onIndexChange={syncUrlToIndex}
        />
      )}
    </div>
  );
}

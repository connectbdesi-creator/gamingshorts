"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CategoryBadge } from "@/components/cards/category-badge";
import { PlatformChip } from "@/components/cards/platform-chip";
import { PageActions } from "@/components/community/page-actions";
import { RelativeTime } from "@/components/format/relative-time";
import { GameBadge } from "@/components/games/game-badge";
import { PictureCredit } from "@/components/media/picture-credit";
import { StoryArt } from "@/components/media/story-art";
import { ReaderComments } from "@/components/reader/reader-comments";
import { ShareButtons } from "@/components/share/share-buttons";
import { formatSourceNames } from "@/lib/format";
import { getSiteUrl } from "@/lib/site";
import type { Card } from "@/types/card";

/**
 * Boxed (not edge-to-edge) Inshorts-style reader, rendered below the sticky
 * header (via the --header-h var, see header-height-observer.tsx) rather
 * than covering it, so the header/nav stays visible and usable on both
 * mobile and desktop while swiping. Vertical scroll-snap gives native
 * swipe-to-advance on touch/mouse-wheel, with arrow keys as a second
 * option. An IntersectionObserver reports the active card so the address
 * bar's slug stays in sync as the user swipes.
 */
export function SwipeReader({
  cards,
  initialIndex = 0,
  onClose,
  onIndexChange,
}: {
  cards: Card[];
  initialIndex?: number;
  onClose: () => void;
  onIndexChange?: (index: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const lastReportedIndexRef = useRef(initialIndex);

  useEffect(() => {
    const el = trackRef.current?.children[initialIndex] as
      | HTMLElement
      | undefined;
    // Explicit "instant" is required here, not just omitting `behavior` —
    // the track has `scroll-smooth` CSS (so goTo()'s manual prev/next
    // scrolls animate nicely), and scrollIntoView's default "auto"
    // behavior inherits that CSS, which made opening any card past the
    // first visibly animate through every card above it first.
    el?.scrollIntoView({ block: "start", behavior: "instant" });
    // Only run on mount: this seeks to the opened card, subsequent index
    // changes come from the user's own scroll and shouldn't re-trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const index = Array.from(track.children).indexOf(entry.target);
            // The browser can deliver multiple callbacks for the same
            // settled index (e.g. as images above/below finish loading and
            // shift layout) — only report real changes so onIndexChange
            // doesn't fire (and rewrite the URL) redundantly for the card
            // that's already active.
            if (index !== -1 && index !== lastReportedIndexRef.current) {
              lastReportedIndexRef.current = index;
              setActiveIndex(index);
              setCommentsOpen(false);
              onIndexChange?.(index);
            }
          }
        }
      },
      { root: track, threshold: [0.6] }
    );

    for (const child of Array.from(track.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [cards, onIndexChange]);

  function goTo(index: number) {
    if (index < 0 || index >= cards.length) return;
    const el = trackRef.current?.children[index] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // The arrow keys belong to a comment being typed.
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") goTo(activeIndex + 1);
      if (e.key === "ArrowUp") goTo(activeIndex - 1);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, activeIndex]);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      style={{ top: "var(--header-h)" }}
    >
      <div className="relative flex h-full w-full max-w-6xl overflow-hidden rounded-card border border-border bg-background shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reader"
          className="absolute right-3 top-2.5 z-10 flex size-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition-colors hover:bg-black/70"
        >
          <X className="size-5" />
        </button>

        <div
          ref={trackRef}
          className="no-scrollbar h-full min-w-0 flex-1 snap-y snap-mandatory overflow-y-scroll scroll-smooth"
        >
          {cards.map((card, i) => (
            <section
              key={card.id}
              className="relative flex h-full w-full snap-start flex-col [scroll-snap-stop:always]"
            >
              <div className="relative h-[30%] w-full shrink-0 sm:h-[50%]">
                <StoryArt card={card} size="lg" className="size-full" />
                <div className="absolute left-4 top-4">
                  <CategoryBadge category={card.category} />
                </div>
                <PictureCredit
                  card={card}
                  className="absolute bottom-2 right-2 rounded-chip bg-black/60 px-2 py-0.5 text-white [&_a:hover]:text-white"
                />
              </div>

              {/* No overflow-y-auto here on purpose — a scrollable region
                  nested inside the track's own swipe-to-advance scroll
                  fights it on touch: a swipe starting inside this div gets
                  captured as an ordinary scroll instead of reaching the
                  outer snap container, so advancing to the next card
                  needed two gestures (scroll this to its end, then swipe
                  again). Headline/summary are clamped so real content
                  reliably fits the space instead; overflow-hidden is a
                  clipping safety net, not a scrollbar, if it doesn't. */}
              <div className="flex flex-1 flex-col gap-2 overflow-hidden px-5 py-3 sm:gap-3 sm:py-4">
                <div className="flex items-center gap-3 text-xs font-semibold tabular-nums text-foreground-muted">
                  <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-border">
                    <span className="block h-full bg-accent" style={{ width: `${((i + 1) / cards.length) * 100}%` }} />
                  </span>
                  {i + 1} of {cards.length}
                </div>
                <h1 className="headline line-clamp-3 shrink-0 text-2xl text-foreground sm:text-3xl">
                  {card.headline}
                </h1>

                {card.game && card.game_label && (
                  <GameBadge
                    slug={card.game}
                    label={card.game_label}
                    className="text-sm font-semibold text-accent hover:text-accent-hover"
                  />
                )}

                <p className="line-clamp-4 text-base leading-relaxed text-foreground sm:line-clamp-none">
                  {card.summary}
                </p>

                <div className="flex flex-wrap gap-2">
                  {card.platform_tags.map((p) => (
                    <PlatformChip key={p} platform={p} />
                  ))}
                </div>

                <div className="mt-auto flex flex-col gap-2 border-t border-border pt-3 text-sm text-foreground-subtle sm:gap-3 sm:pt-4">
                  <div className="flex items-center justify-between">
                    <span>
                      {formatSourceNames(card.sources)} · <RelativeTime dateStr={card.published_at} />
                    </span>
                    <a
                      href={card.sources[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-accent hover:text-accent-hover"
                    >
                      Full report
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <PageActions page={`/news/${card.slug}`} onOpenComments={() => setCommentsOpen(true)} />
                    <ShareButtons
                      url={`${getSiteUrl()}/news/${card.slug}`}
                      title={card.headline}
                    />
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>

        <ReaderComments
          card={cards[activeIndex]}
          open={commentsOpen}
          onClose={() => setCommentsOpen(false)}
        />
      </div>
    </div>
  );
}

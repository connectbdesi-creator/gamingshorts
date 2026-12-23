"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CommentThread } from "@/components/comments/comment-thread";
import { PlayerReviews } from "@/components/comments/player-reviews";
import { cn } from "@/lib/utils";
import type { Card } from "@/types/card";

const WIDE = "(min-width: 48rem)";

function useWideScreen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia(WIDE).matches,
    () => false
  );
}

/**
 * The open story's comments: always beside it on wide screens, a sheet over
 * it on phones. Kept outside the reader's scroll track, so scrolling the
 * comments never swipes to another story.
 */
export function ReaderComments({ card, open, onClose }: { card: Card; open: boolean; onClose: () => void }) {
  const page = `/news/${card.slug}`;
  const rated = card.category === "reviews" && card.game && card.game_label;
  const wide = useWideScreen();
  const scroller = useRef<HTMLDivElement>(null);
  // Swiping quickly past stories shouldn't load the comments of each one.
  const [settled, setSettled] = useState(page);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(page), 250);
    return () => clearTimeout(timer);
  }, [page]);

  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [settled]);

  if (!wide && !open) return null;

  return (
    <aside
      aria-label="Comments"
      className={cn(
        "flex flex-col bg-background",
        wide
          ? "w-80 shrink-0 border-l border-border lg:w-96"
          : "absolute inset-x-0 bottom-0 z-20 h-4/5 rounded-t-card border-t border-border shadow-2xl"
      )}
    >
      <div className="flex min-h-14 items-center justify-between border-b border-border px-5">
        <h2 className="headline text-xl text-foreground">{rated ? "Player reviews" : "Comments"}</h2>
        {!wide && (
          <button type="button" onClick={onClose} aria-label="Close comments" className="-mr-2 flex size-10 items-center justify-center text-foreground-muted">
            <X className="size-5" />
          </button>
        )}
      </div>
      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
        {settled !== page ? (
          <p className="text-sm text-foreground-muted">Loading…</p>
        ) : (
          <div key={page}>
            {rated && (
              <section aria-label="Player reviews" className="mb-10">
                <PlayerReviews slug={card.game!} label={card.game_label!} />
              </section>
            )}
            {rated && <h2 className="headline mb-4 text-xl text-foreground">Comments</h2>}
            <CommentThread page={page} />
          </div>
        )}
      </div>
    </aside>
  );
}

"use client";

import { Play } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { StoryMeta } from "@/components/cards/story-meta";
import { PageActions } from "@/components/community/page-actions";
import { StoryArt } from "@/components/media/story-art";
import type { Card } from "@/types/card";

const SwipeReader = dynamic(
  () => import("@/components/reader/swipe-reader").then((mod) => mod.SwipeReader),
  { ssr: false }
);

/** The top of the homepage: one lead story, then the rest of the brief in order. */
export function Brief({ cards, dateLabel }: { cards: Card[]; dateLabel: string }) {
  const [reading, setReading] = useState(false);
  const [lead, ...rest] = cards;
  if (!lead) return null;

  return (
    <section aria-labelledby="brief">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="brief" className="headline text-3xl text-foreground sm:text-4xl">The gaming brief</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {dateLabel}. {cards.length} stories, 60 words or fewer each.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReading(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-chip bg-accent px-4 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          <Play className="size-4 fill-current" />
          Read all {cards.length} in 2 minutes
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <article>
          <Link href={`/news/${lead.slug}`} prefetch={false} className="group block">
            <StoryArt card={lead} size="lg" priority className="aspect-[16/9] w-full rounded-card" />
            <h2 className="headline mt-4 text-3xl text-foreground group-hover:text-accent sm:text-[2.75rem]">
              {lead.headline}
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-foreground-muted">{lead.summary}</p>
          </Link>
          <StoryMeta card={lead} className="mt-3" />
          <PageActions page={`/news/${lead.slug}`} className="mt-1" />
        </article>

        <ol start={2} className="flex flex-col divide-y divide-border border-y border-border">
          {rest.map((card, i) => (
            <li key={card.id} className="flex flex-1 flex-col justify-center py-3">
              <Link href={`/news/${card.slug}`} prefetch={false} className="group flex w-full items-center gap-4">
                <span aria-hidden className="headline w-6 shrink-0 self-start text-3xl text-accent">{i + 2}</span>
                <span className="min-w-0 flex-1">
                  <span className="headline block text-xl text-foreground group-hover:text-accent">{card.headline}</span>
                  <StoryMeta card={card} className="mt-1.5" />
                </span>
                <StoryArt card={card} className="aspect-square w-20 shrink-0 rounded-card" />
              </Link>
              <PageActions page={`/news/${card.slug}`} className="pl-10" />
            </li>
          ))}
        </ol>
      </div>

      {reading && <SwipeReader cards={cards} onClose={() => setReading(false)} />}
    </section>
  );
}

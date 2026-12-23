import type { Metadata } from "next";
import Link from "next/link";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { Brief } from "@/components/home/brief";
import { YourGames } from "@/components/home/your-games";
import { getAllCards, getBrief, LIST_LIMIT } from "@/lib/cards";
import { formatDate } from "@/lib/format";
import { getUpcomingGames, hasPlaceholderDate } from "@/lib/game-info";
import { getTopGames } from "@/lib/games";
import { GTA6_STATUS } from "@/lib/gta6";
import { pageAlternates } from "@/lib/site";

export const metadata: Metadata = {
  alternates: pageAlternates("/"),
};

const FOLLOWABLE_STORIES = 100;
const SUGGESTED_GAMES = 8;
const UPCOMING_SHOWN = 6;

function dayAndMonth(date: string) {
  const [day, month] = new Date(date)
    .toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
    .split(" ");
  return { day, month };
}

export default function HomePage() {
  const cards = getAllCards();
  const brief = getBrief();
  const inBrief = new Set(brief.map((c) => c.id));
  const upcoming = getUpcomingGames().filter((g) => !hasPlaceholderDate(g.released!)).slice(0, UPCOMING_SHOWN);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-8">
      <Brief cards={brief} dateLabel={formatDate(cards[0]?.published_at ?? new Date().toISOString())} />

      <section aria-labelledby="gta-6" className="rounded-card bg-foreground p-6 text-background sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="gta-6" className="headline text-2xl">GTA 6 right now</h2>
          <Link href="/gta-6" className="text-sm font-semibold underline underline-offset-4">
            Details, sources and India price
          </Link>
        </div>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          {GTA6_STATUS.map((row) => (
            <div key={row.topic}>
              <dt className="text-sm opacity-80">{row.topic}</dt>
              <dd className="headline mt-0.5 text-3xl">{row.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <YourGames
          stories={cards
            .filter((c) => c.game)
            .slice(0, FOLLOWABLE_STORIES)
            .map(({ slug, headline, published_at, game }) => ({ slug, headline, published_at, game }))}
          suggestions={getTopGames(cards, SUGGESTED_GAMES).map(({ slug, label }) => ({ slug, label }))}
        />

        {upcoming.length > 0 && (
          <section aria-labelledby="coming-up">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="coming-up" className="headline text-2xl text-foreground">Coming up</h2>
              <Link href="/release-calendar" className="text-sm font-semibold text-accent hover:text-accent-hover">
                All release dates
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {upcoming.map((game) => {
                const { day, month } = dayAndMonth(game.released!);
                return (
                  <li key={game.slug}>
                    <Link href={`/game/${game.slug}`} prefetch={false} className="group flex items-center gap-4 py-2.5">
                      <span className="headline w-16 shrink-0 text-lg tabular-nums text-accent">
                        {day} {month}
                      </span>
                      <span className="min-w-0 flex-1 font-semibold text-foreground group-hover:text-accent">{game.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <section aria-labelledby="latest">
        <h2 id="latest" className="headline mb-4 text-2xl text-foreground">Latest stories</h2>
        <FilterableCardGrid cards={cards.filter((c) => !inBrief.has(c.id)).slice(0, LIST_LIMIT)} showCategoryTabs />
        <Link href="/archive" className="mt-8 inline-block text-sm font-semibold text-accent hover:text-accent-hover">
          Browse all stories
        </Link>
      </section>
    </div>
  );
}

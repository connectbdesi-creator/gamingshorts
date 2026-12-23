import Link from "next/link";
import { getUpcomingGames, hasPlaceholderDate } from "@/lib/game-info";

function formatDay(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** The next games out, by date. */
export function ComingUp({ limit }: { limit: number }) {
  const games = getUpcomingGames().filter((g) => !hasPlaceholderDate(g.released!)).slice(0, limit);
  if (games.length === 0) return null;

  return (
    <section aria-labelledby="coming-up">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="coming-up" className="headline text-2xl text-foreground">Coming up</h2>
        <Link href="/release-calendar" className="py-1 text-sm font-semibold text-accent hover:text-accent-hover">
          All release dates
        </Link>
      </div>
      <ul className="mt-4 divide-y divide-border border-y border-border">
        {games.map((game) => (
          <li key={game.slug}>
            <Link href={`/game/${game.slug}`} prefetch={false} className="group flex items-center gap-4 py-2.5">
              <span className="headline w-16 shrink-0 text-lg tabular-nums text-accent">{formatDay(game.released!)}</span>
              <span className="min-w-0 flex-1 font-semibold text-foreground group-hover:text-accent">{game.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

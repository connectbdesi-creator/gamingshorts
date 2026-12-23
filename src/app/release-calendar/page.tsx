import type { Metadata } from "next";
import Link from "next/link";
import { RemoteImage } from "@/components/media/remote-image";
import { formatMonth } from "@/lib/format";
import { getUpcomingGames, hasPlaceholderDate, smallImage } from "@/lib/game-info";
import { JsonLd } from "@/components/seo/json-ld";
import { gameId, pageSchema } from "@/lib/schema";
import { getSiteUrl, pageMetadata } from "@/lib/site";
import type { GameInfo } from "@/types/game-info";

const TITLE = "Video Game Release Calendar";
const DESCRIPTION = "Upcoming video game release dates by month for PC, PlayStation, Xbox, Nintendo Switch, mobile and VR.";
const GAMES_IN_SCHEMA = 50;

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/release-calendar" });

function formatDay(released: string): string {
  return new Date(released).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default function ReleaseCalendarPage() {
  const upcoming = getUpcomingGames();
  const undated = upcoming.filter((g) => hasPlaceholderDate(g.released!));
  const byMonth = new Map<string, GameInfo[]>();
  for (const game of upcoming) {
    if (hasPlaceholderDate(game.released!)) continue;
    const month = formatMonth(game.released!.slice(0, 7));
    byMonth.set(month, [...(byMonth.get(month) ?? []), game]);
  }
  if (undated.length > 0) byMonth.set("Date to be confirmed", undated);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <JsonLd
        data={pageSchema({
          type: "CollectionPage",
          name: TITLE,
          description: DESCRIPTION,
          pathname: "/release-calendar",
          items: upcoming
            .filter((game) => !hasPlaceholderDate(game.released!))
            .slice(0, GAMES_IN_SCHEMA)
            .map((game) => ({
              item: {
                "@type": "VideoGame",
                "@id": gameId(game.slug),
                name: game.name,
                url: `${getSiteUrl()}/game/${game.slug}`,
                datePublished: game.released,
                gamePlatform: game.platforms.length > 0 ? game.platforms : undefined,
              },
            })),
        })}
      />
      <h1 className="headline text-4xl text-foreground">{TITLE}</h1>
      <p className="mt-2 text-sm text-foreground-muted">
        Upcoming games we have a release date for. Dates come from{" "}
        <a
          href="https://rawg.io/"
          target="_blank"
          rel="noopener"
          className="font-medium text-accent hover:text-accent-hover"
        >
          RAWG
        </a>{" "}
        and can change, so check the store page before you plan around one.
      </p>

      {upcoming.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-border p-6 text-center text-sm text-foreground-subtle">
          No upcoming release dates yet.
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-8">
          {Array.from(byMonth.entries()).map(([month, games]) => (
            <section key={month}>
              <h2 className="mb-3 text-lg font-bold text-foreground">
                {month}
              </h2>
              <div className="flex flex-col gap-2">
                {games.map((game) => (
                  <Link
                    key={game.slug}
                    href={`/game/${game.slug}`}
                    prefetch={false}
                    className="flex items-center gap-4 rounded-card border border-border bg-surface p-3 transition-colors hover:border-accent/50"
                  >
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-chip bg-background-elevated">
                      {game.background_image && (
                        <RemoteImage src={smallImage(game.background_image)} alt="" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-foreground">{game.name}</div>
                      {game.platforms.length > 0 && (
                        <div className="truncate text-xs text-foreground-subtle">
                          {game.platforms.join(", ")}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 text-right text-sm font-medium text-accent">
                      {hasPlaceholderDate(game.released!)
                        ? game.released!.slice(0, 4)
                        : formatDay(game.released!)}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

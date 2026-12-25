import type { Metadata } from "next";
import Link from "next/link";
import { RemoteImage } from "@/components/media/remote-image";
import { getAllCards } from "@/lib/cards";
import { formatMonth } from "@/lib/format";
import { kebabCase } from "@/lib/game-names";
import { getFeaturedGames, getUndatedGames, getUpcomingGames, getUpcomingPorts } from "@/lib/game-info";
import { smallImage } from "@/lib/images";
import { JsonLd } from "@/components/seo/json-ld";
import { gameId, pageSchema } from "@/lib/schema";
import { getSiteUrl, pageMetadata } from "@/lib/site";
import type { GameInfo } from "@/types/game-info";

const TITLE = "Video Game Release Calendar";
const DESCRIPTION = "Upcoming video game release dates by month for PC, PlayStation, Xbox, Nintendo Switch, mobile and VR.";
const GAMES_IN_SCHEMA = 100;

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
  const undated = getUndatedGames();
  const featured = getFeaturedGames();
  const listed = [...upcoming, ...getUpcomingPorts()].sort((a, b) => a.released.localeCompare(b.released));
  /** From the game's latest story when neither RAWG nor we have one. */
  const picture = (game: GameInfo) => game.background_image ?? game.image?.url ?? getAllCards().find((c) => c.game === game.slug && c.image)?.image?.url;
  const byMonth = new Map<string, GameInfo[]>();
  for (const game of listed) {
    const month = formatMonth(game.released.slice(0, 7));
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
        Upcoming games with an announced date or window. Dates come from official store pages, outlets&rsquo; reports and{" "}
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

      {byMonth.size === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-border p-6 text-center text-sm text-foreground-subtle">
          No upcoming release dates yet.
        </p>
      ) : (
        <>
          {featured.length > 0 && (
            <section aria-labelledby="featured" className="mt-8">
              <h2 id="featured" className="headline mb-3 text-2xl text-foreground">Biggest games on the way</h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {featured.map((game) => {
                  const image = picture(game);
                  return (
                    <li key={game.slug}>
                      <Link
                        href={`/game/${game.slug}`}
                        prefetch={false}
                        className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface transition-colors hover:border-accent/50"
                      >
                        <div className="relative aspect-video bg-background-elevated">
                          {image && <RemoteImage src={smallImage(image)} alt="" />}
                        </div>
                        <div className="p-3">
                          <div className="font-semibold leading-snug text-foreground">{game.name}</div>
                          <div className="mt-1 text-sm font-medium text-accent">
                            {game.released ? formatDay(game.released) : game.release_window}
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <nav aria-label="Months" className="mt-10 flex flex-wrap gap-2">
            {Array.from(byMonth.keys(), (month) => (
              <a
                key={month}
                href={`#${kebabCase(month)}`}
                className="rounded-chip border border-border px-3 py-1.5 text-sm font-medium text-foreground-muted hover:border-accent/50 hover:text-foreground"
              >
                {month}
              </a>
            ))}
          </nav>
          <div className="mt-8 flex flex-col gap-8">
            {Array.from(byMonth.entries()).map(([month, games]) => (
              <section key={month} aria-labelledby={kebabCase(month)}>
                <h2 id={kebabCase(month)} className="mb-3 scroll-mt-24 text-lg font-bold text-foreground">
                  {month}
                </h2>
                <div className="flex flex-col gap-2">
                  {games.map((game) => {
                    const image = picture(game);
                    return (
                      <Link
                        key={`${game.slug}-${game.released}`}
                        href={`/game/${game.slug}`}
                        prefetch={false}
                        className="flex items-center gap-4 rounded-card border border-border bg-surface p-3 transition-colors hover:border-accent/50"
                      >
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-chip bg-background-elevated">
                          {image && <RemoteImage src={smallImage(image)} alt="" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-foreground">{game.name}</div>
                          {game.platforms.length > 0 && (
                            <div className="truncate text-xs text-foreground-subtle">
                              {[game.note, game.platforms.join(", ")].filter(Boolean).join(" · ")}
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right text-sm font-medium text-accent">
                          {game.released ? formatDay(game.released) : game.release_window}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { SiteLogo } from "@/components/layout/site-logo";
import { getAllCards } from "@/lib/cards";
import { getTopGames } from "@/lib/games";
import { SITE_OPERATOR } from "@/lib/legal";
import { FOOTER_LEGAL_NAV, FOOTER_PLATFORM_NAV, PRIMARY_NAV } from "@/lib/nav";

export async function SiteFooter() {
  const topGames = getTopGames(getAllCards().slice(0, 200), 5);

  return (
    <footer className="border-t border-border bg-background-elevated">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-3 sm:col-span-1">
          <SiteLogo />
          <p className="text-sm leading-relaxed text-foreground-muted">
            The gaming news that matters, in 60 words or fewer, with a link to the
            original report.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-foreground">
            Platforms
          </h2>
          <nav className="flex flex-col gap-2 text-sm text-foreground-muted">
            {FOOTER_PLATFORM_NAV.map((item) => (
              <Link key={item.href} href={item.href} className="w-fit hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-foreground">
            Explore
          </h2>
          <nav className="flex flex-col gap-2 text-sm text-foreground-muted">
            <Link href="/" className="w-fit hover:text-foreground">
              Home
            </Link>
            {PRIMARY_NAV.map((item) => (
              <Link key={item.href} href={item.href} prefetch={false} className="w-fit hover:text-foreground">
                {item.label}
              </Link>
            ))}
            <Link href="/archive" className="w-fit hover:text-foreground">
              All stories
            </Link>
          </nav>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-foreground">
            Top games
          </h2>
          {topGames.length > 0 ? (
            <nav className="flex flex-col gap-2 text-sm text-foreground-muted">
              {topGames.map((game) => (
                <Link
                  key={game.slug}
                  href={`/game/${game.slug}`}
                  prefetch={false}
                  className="w-fit hover:text-foreground"
                >
                  {game.label}
                </Link>
              ))}
            </nav>
          ) : (
            <p className="text-sm text-foreground-subtle">Check back soon.</p>
          )}
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-foreground-subtle sm:flex-row">
          <p>
            Game pictures and data from{" "}
            <a href="https://rawg.io/" target="_blank" rel="noopener" className="underline hover:text-foreground">
              RAWG
            </a>
            . © {new Date().getFullYear()} {SITE_OPERATOR}. All rights reserved.
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            {FOOTER_LEGAL_NAV.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-foreground">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

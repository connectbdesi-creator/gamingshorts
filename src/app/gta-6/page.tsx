import type { Metadata } from "next";
import Link from "next/link";
import { CardGrid } from "@/components/cards/card-grid";
import { FollowButton } from "@/components/games/follow-button";
import { getAllCards } from "@/lib/cards";
import { CHECKED_ON, GTA6_INDIA_PRICES, GTA6_STATUS } from "@/lib/gta6";
import { formatDate } from "@/lib/format";
import { pageAlternates } from "@/lib/site";

const GAME = { slug: "grand-theft-auto-6", label: "Grand Theft Auto VI" };
const STORIES_SHOWN = 9;
const TITLE = "GTA 6 PC release date, Online and price";
const DESCRIPTION =
  "Is GTA 6 on PC yet? When is GTA 6 Online? What Rockstar has confirmed, what is only reported, and the price in India.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: pageAlternates("/gta-6"),
  openGraph: { type: "website", title: TITLE, description: DESCRIPTION },
};

function Source({ source }: { source: { name: string; url: string } }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:text-accent-hover">
      {source.name}
    </a>
  );
}

export default function Gta6Page() {
  const cards = getAllCards().filter((c) => c.game === GAME.slug).slice(0, STORIES_SHOWN);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="headline text-4xl text-foreground sm:text-5xl">GTA 6: what&rsquo;s out and what isn&rsquo;t</h1>
          <p className="mt-2 text-sm text-foreground-muted">Last checked on {formatDate(CHECKED_ON)}.</p>
        </div>
        <FollowButton game={GAME} />
      </div>

      <dl className="mt-6 grid gap-4 md:grid-cols-3">
        {GTA6_STATUS.map((row) => (
          <div key={row.topic} className="rounded-card border border-border bg-surface p-5">
            <dt className="text-sm font-semibold text-foreground-muted">{row.topic}</dt>
            <dd>
              <p className="headline mt-1 text-3xl text-foreground">{row.answer}</p>
              <p className="mt-3 text-sm leading-relaxed text-foreground-muted">{row.detail}</p>
              <p className="mt-3 text-xs text-foreground-subtle">Source: <Source source={row.source} /></p>
            </dd>
          </div>
        ))}
      </dl>

      <section className="mt-10 max-w-2xl">
        <h2 className="headline text-2xl text-foreground">GTA 6 price in India</h2>
        <table className="mt-3 w-full text-left text-foreground">
          <tbody className="divide-y divide-border border-y border-border">
            {GTA6_INDIA_PRICES.rows.map((row) => (
              <tr key={row.edition}>
                <th scope="row" className="py-3 pr-4 font-normal">{row.edition}</th>
                <td className="py-3 text-right font-bold tabular-nums">{row.price}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-foreground-subtle">
          {GTA6_INDIA_PRICES.note} Source: <Source source={GTA6_INDIA_PRICES.source} />
        </p>
      </section>

      {cards.length > 0 && (
        <section className="mt-10">
          <h2 className="headline mb-4 text-2xl text-foreground">Latest GTA 6 stories</h2>
          <CardGrid cards={cards} />
          <Link href={`/game/${GAME.slug}`} prefetch={false} className="mt-6 inline-block text-sm font-semibold text-accent hover:text-accent-hover">
            All GTA 6 stories
          </Link>
        </section>
      )}
    </div>
  );
}

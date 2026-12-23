import type { Metadata } from "next";
import Link from "next/link";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { Brief } from "@/components/home/brief";
import { ComingUp } from "@/components/home/coming-up";
import { YourGames } from "@/components/home/your-games";
import { getAllCards, getBrief, LIST_LIMIT } from "@/lib/cards";
import { formatDate } from "@/lib/format";
import { getTopGames } from "@/lib/games";
import { JsonLd } from "@/components/seo/json-ld";
import { listPageSchema } from "@/lib/schema";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${SITE_NAME}: ${SITE_TAGLINE}`, description: SITE_DESCRIPTION, pathname: "" }),
  title: { absolute: `${SITE_NAME}: ${SITE_TAGLINE}` },
};

const FOLLOWABLE_STORIES = 100;
const SUGGESTED_GAMES = 8;
const UPCOMING_SHOWN = 6;

export default function HomePage() {
  const cards = getAllCards();
  const brief = getBrief();
  const inBrief = new Set(brief.map((c) => c.id));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-8">
      <JsonLd data={listPageSchema(`${SITE_NAME}: ${SITE_TAGLINE}`, SITE_DESCRIPTION, "", brief)} />
      <Brief cards={brief} dateLabel={formatDate(cards[0]?.published_at ?? new Date().toISOString())} />

      <section aria-labelledby="latest">
        <h2 id="latest" className="headline mb-4 text-2xl text-foreground">Latest news</h2>
        <FilterableCardGrid cards={cards.filter((c) => !inBrief.has(c.id)).slice(0, LIST_LIMIT)} showCategoryTabs />
        <Link href="/archive" className="mt-6 inline-block py-2 text-sm font-semibold text-accent hover:text-accent-hover">
          Browse all stories
        </Link>
      </section>

      <div className="grid gap-12 lg:grid-cols-2">
        <YourGames
          stories={cards
            .filter((c) => c.game)
            .slice(0, FOLLOWABLE_STORIES)
            .map(({ slug, headline, published_at, game }) => ({ slug, headline, published_at, game }))}
          suggestions={getTopGames(cards, SUGGESTED_GAMES).map(({ slug, label }) => ({ slug, label }))}
        />

        <ComingUp limit={UPCOMING_SHOWN} />
      </div>
    </div>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { StoryList } from "@/components/cards/story-list";
import { CommentThread } from "@/components/comments/comment-thread";
import { LazySection } from "@/components/comments/lazy-section";
import { PlayerReviews } from "@/components/comments/player-reviews";
import { PageActions } from "@/components/community/page-actions";
import { FollowButton } from "@/components/games/follow-button";
import { GameInfoPanel } from "@/components/games/game-info-panel";
import { GameQuestions } from "@/components/games/game-questions";
import { ComingUp } from "@/components/home/coming-up";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { getGameInfo, getUpcomingGames, hasPlaceholderDate, isRatable } from "@/lib/game-info";
import { getGameIndex } from "@/lib/games";
import { breadcrumbs } from "@/lib/schema";
import { getSiteUrl, pageAlternates } from "@/lib/site";
import { RATABLE_META } from "@/types/community";

/** Longer names leave no room for more in a search result's title. */
const MAX_NAME_WITH_DATE = 28;

type Props = { params: Promise<{ slug: string }> };

/** Every game with stories, plus every game the release calendar links to. */
export function generateStaticParams() {
  const slugs = new Set([
    ...getGameIndex(getAllCards()).map((g) => g.slug),
    ...getUpcomingGames().map((g) => g.slug),
  ]);
  return Array.from(slugs, (slug) => ({ slug }));
}

function getGamePage(slug: string) {
  const cards = getAllCards().filter((c) => c.game === slug);
  const info = getGameInfo(slug);
  const label = cards[0]?.game_label ?? info?.name;
  return label ? { label, cards, info, ratable: isRatable(slug, cards) } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const game = getGamePage(slug);
  if (!game) return {};

  const description = `${game.label} news in 60 words or fewer, plus release date and platforms.`;

  return {
    title: game.info?.released && game.label.length <= MAX_NAME_WITH_DATE ? `${game.label} News and Release Date` : `${game.label} News`,
    description,
    // Nothing for a searcher until a reviewed story exists.
    ...(game.cards.some((c) => c.checked) ? {} : { robots: { index: false } }),
    alternates: pageAlternates(`/game/${slug}`),
    ...(game.ratable ? { other: { [RATABLE_META]: "yes" } } : {}),
    openGraph: { type: "website", title: game.label, description, images: ["/opengraph-image.png"] },
  };
}

export default async function GamePage({ params }: Props) {
  const { slug } = await params;
  const game = getGamePage(slug);
  if (!game) notFound();

  const { cards, info, ratable } = game;
  const page = `/game/${slug}`;
  const url = `${getSiteUrl()}${page}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${game.label} news`,
        description: `${game.label} news in 60 words or fewer.`,
        url,
        ...(info?.background_image ? { image: info.background_image } : {}),
      },
      breadcrumbs([{ name: game.label, pathname: `/game/${slug}` }]),
      ...(info
        ? [
            {
              "@type": "VideoGame",
              name: info.name,
              description: info.description ?? undefined,
              image: info.background_image ?? undefined,
              datePublished: info.released && !hasPlaceholderDate(info.released) ? info.released : undefined,
              genre: info.genres.length > 0 ? info.genres : undefined,
              publisher: info.publishers.map((name) => ({
                "@type": "Organization",
                name,
              })),
              author: info.developers.map((name) => ({
                "@type": "Organization",
                name,
              })),
              gamePlatform: info.platforms.length > 0 ? info.platforms : undefined,
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={jsonLd} />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="headline text-4xl text-foreground">{game.label}</h1>
          <PageActions page={page} className="mt-1" />
        </div>
        <FollowButton game={{ slug, label: game.label }} />
      </div>

      <GameInfoPanel name={game.label} info={info} image={cards.find((c) => c.image)?.image} />

      <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <section aria-labelledby="stories">
            <h2 id="stories" className="headline mb-4 text-2xl text-foreground">Latest news</h2>
            {cards.length === 0 ? (
              <p className="text-foreground-muted">
                No news on {game.label} yet. Follow the game to see new stories about it on the homepage.
              </p>
            ) : (
              <>
                <FilterableCardGrid cards={cards.slice(0, LIST_LIMIT)} columns={2} showPlatformFilter={false} />
                <StoryList cards={cards.slice(LIST_LIMIT)} />
              </>
            )}
          </section>
          <LazySection id="reviews" title="Player reviews">
            {ratable ? (
              <PlayerReviews slug={slug} label={game.label} />
            ) : (
              <p className="text-foreground-muted">
                Player reviews open once {game.label} is out. Until then, vote and share your hopes below.
              </p>
            )}
          </LazySection>
          <LazySection id="comments" title="Discussion">
            <CommentThread page={page} />
          </LazySection>
        </div>

        <aside className="mt-14 flex flex-col gap-12 lg:mt-0">
          {info && <GameQuestions name={game.label} info={info} />}
          <ComingUp limit={6} />
        </aside>
      </div>
    </div>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { StoryList } from "@/components/cards/story-list";
import { CommentThread } from "@/components/comments/comment-thread";
import { LazySection } from "@/components/comments/lazy-section";
import { PlayerReviews } from "@/components/comments/player-reviews";
import { PageActions } from "@/components/community/page-actions";
import { AlertsLink } from "@/components/alerts/alerts-link";
import { FollowButton } from "@/components/games/follow-button";
import { GameInfoPanel } from "@/components/games/game-info-panel";
import { GameQuestions } from "@/components/games/game-questions";
import { ComingUp } from "@/components/home/coming-up";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { getGameInfo, getUndatedGames, getUpcomingGames, getUpcomingPorts, isRatable } from "@/lib/game-info";
import { getGameQuestions, type GameQuestion } from "@/lib/game-questions";
import { getGameIndex } from "@/lib/games";
import { isGameIndexable, NOINDEX } from "@/lib/indexing";
import { gameId, listPageSchema } from "@/lib/schema";
import { getSiteUrl, pageMetadata } from "@/lib/site";
import { RATABLE_META } from "@/types/community";

/** Longer names leave no room for more in a search result's title. */
const MAX_NAME_WITH_DATE = 28;

type Props = { params: Promise<{ slug: string }> };

/** Every game with stories, plus every game the release calendar links to. */
export function generateStaticParams() {
  const slugs = new Set([
    ...getGameIndex(getAllCards()).map((g) => g.slug),
    ...[...getUpcomingGames(), ...getUpcomingPorts(), ...getUndatedGames()].map((g) => g.slug),
  ]);
  return Array.from(slugs, (slug) => ({ slug }));
}

function getGamePage(slug: string) {
  const cards = getAllCards().filter((c) => c.game === slug);
  const info = getGameInfo(slug);
  const label = cards[0]?.game_label ?? info?.name;
  return label ? { label, cards, info, ratable: isRatable(slug, cards), questions: info ? getGameQuestions(label, info) : [] } : null;
}

/** Opens with the release date, the thing most people search for. */
function describe(label: string, questions: GameQuestion[]): string {
  return [...questions.slice(0, 2).map((q) => q.answer), `The latest ${label} news, leaks and updates in 60 words or fewer, each linked to the original report.`].join(" ");
}

function organizations(names: string[]) {
  return names.length > 0 ? names.map((name) => ({ "@type": "Organization", name })) : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const game = getGamePage(slug);
  if (!game) return {};

  const description = describe(game.label, game.questions);

  return {
    ...pageMetadata({
      title:
        (game.info?.released || game.info?.release_window) && game.label.length <= MAX_NAME_WITH_DATE
          ? `${game.label} Release Date and News`
          : `${game.label} News`,
      description,
      pathname: `/game/${slug}`,
    }),
    ...(isGameIndexable(game.cards, game.questions.length) ? {} : NOINDEX),
    ...(game.ratable ? { other: { [RATABLE_META]: "yes" } } : {}),
  };
}

export default async function GamePage({ params }: Props) {
  const { slug } = await params;
  const game = getGamePage(slug);
  if (!game) notFound();

  const { cards, info, ratable, questions } = game;
  const page = `/game/${slug}`;
  const url = `${getSiteUrl()}${page}`;

  const listing = listPageSchema(`${game.label} news`, describe(game.label, questions), page, cards);
  const jsonLd = {
    ...listing,
    "@graph": [
      ...listing["@graph"],
      ...(info
        ? [
            {
              "@type": "VideoGame",
              "@id": gameId(slug),
              url,
              name: info.name,
              description: info.description ?? undefined,
              image: info.background_image ?? info.image?.url,
              datePublished: info.released ?? undefined,
              genre: info.genres.length > 0 ? info.genres : undefined,
              publisher: organizations(info.publishers),
              author: organizations(info.developers),
              gamePlatform: info.platforms.length > 0 ? info.platforms : undefined,
            },
          ]
        : []),
      ...(questions.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: questions.map((q) => ({
                "@type": "Question",
                name: q.question,
                acceptedAnswer: { "@type": "Answer", text: q.answer },
              })),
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
          {questions.length > 0 && <p className="mt-2 max-w-2xl text-lg text-foreground-muted">{questions[0].answer}</p>}
          <PageActions page={page} className="mt-1" />
        </div>
        <div className="flex flex-wrap items-center gap-x-4">
          <FollowButton game={{ slug, label: game.label }} />
          <AlertsLink />
        </div>
      </div>

      <GameInfoPanel name={game.label} info={info} image={cards.find((c) => c.image)?.image} />

      <div className="grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <section aria-labelledby="stories">
            <h2 id="stories" className="headline mb-4 text-2xl text-foreground">Latest news</h2>
            {cards.length === 0 ? (
              <p className="text-foreground-muted">
                No news on {game.label} yet. Follow the game to see new stories about it on the homepage, or get an alert.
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
          <GameQuestions name={game.label} questions={questions} />
          <ComingUp limit={6} />
        </aside>
      </div>
    </div>
  );
}

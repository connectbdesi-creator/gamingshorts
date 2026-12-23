import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardGrid } from "@/components/cards/card-grid";
import { PlatformChip } from "@/components/cards/platform-chip";
import { StoryMeta } from "@/components/cards/story-meta";
import { UncheckedNote } from "@/components/cards/unchecked-note";
import { UnconfirmedNote } from "@/components/cards/unconfirmed-note";
import { CommentThread } from "@/components/comments/comment-thread";
import { LazySection } from "@/components/comments/lazy-section";
import { PlayerReviews } from "@/components/comments/player-reviews";
import { PageActions } from "@/components/community/page-actions";
import { FollowButton } from "@/components/games/follow-button";
import { GameBadge } from "@/components/games/game-badge";
import { PictureCredit } from "@/components/media/picture-credit";
import { StoryArt } from "@/components/media/story-art";
import { ArticleReaderLauncher } from "@/components/reader/article-reader-launcher";
import { JsonLd } from "@/components/seo/json-ld";
import { ShareButtons } from "@/components/share/share-buttons";
import { getCategory } from "@/lib/categories";
import { getAllCards, getCard, getRelatedCards } from "@/lib/cards";
import { formatDate } from "@/lib/format";
import { breadcrumbs, PUBLISHER } from "@/lib/schema";
import { getSiteUrl, pageAlternates } from "@/lib/site";

const READER_LENGTH = 12;
const RELATED_SHOWN = 3;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllCards().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const card = getCard(slug);
  if (!card) return {};

  const url = `${getSiteUrl()}/news/${card.slug}`;
  const image = `/og/${card.category}.png`;

  return {
    // Search results cut titles at about 60 characters, so the site's name goes only where it fits.
    title: card.headline.length > 45 ? { absolute: card.headline } : card.headline,
    ...(card.checked ? {} : { robots: { index: false } }),
    description: card.summary,
    alternates: pageAlternates(`/news/${card.slug}`),
    openGraph: {
      type: "article",
      title: card.headline,
      description: card.summary,
      url,
      images: [{ url: image, width: 1200, height: 630 }],
      publishedTime: card.published_at,
    },
    twitter: {
      card: "summary_large_image",
      title: card.headline,
      description: card.summary,
      images: [image],
    },
  };
}

export default async function NewsCardPage({ params }: Props) {
  const { slug } = await params;
  const card = getCard(slug);
  if (!card) notFound();

  const categoryInfo = getCategory(card.category);
  const related = getRelatedCards(card, READER_LENGTH);
  const url = `${getSiteUrl()}/news/${card.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        headline: card.headline,
        description: card.summary,
        image: [`${getSiteUrl()}/og/${card.category}.png`],
        datePublished: card.published_at,
        dateModified: card.published_at,
        articleSection: categoryInfo?.label ?? card.category,
        keywords: [categoryInfo?.label, card.game_label, ...card.platform_tags]
          .filter(Boolean)
          .join(", "),
        isBasedOn: card.sources.map((s) => s.url),
        citation: card.sources.map((s) => s.url),
        ...(card.game_label ? { about: { "@type": "VideoGame", name: card.game_label } } : {}),
        inLanguage: "en-US",
        isAccessibleForFree: true,
        author: PUBLISHER,
        publisher: PUBLISHER,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      },
      breadcrumbs([
        { name: categoryInfo?.label ?? card.category, pathname: `/category/${card.category}` },
        { name: card.headline, pathname: `/news/${card.slug}` },
      ]),
    ],
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <JsonLd data={jsonLd} />

      <article className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <div>
          <StoryArt card={card} size="lg" className="aspect-[16/9] w-full rounded-card lg:aspect-[4/3]" />
          <PictureCredit card={card} className="mt-2" />
        </div>

        <div>
          <StoryMeta card={card} />
          <h1 className="headline mt-2 text-3xl text-foreground sm:text-4xl">{card.headline}</h1>
          <p className="mt-4 text-lg leading-relaxed text-foreground">{card.summary}</p>

          <p className="mt-3 text-sm text-foreground-subtle">
            Published <time dateTime={card.published_at}>{formatDate(card.published_at)}</time>
          </p>

          {card.category === "leaks" && <UnconfirmedNote />}
          {!card.checked && <UncheckedNote />}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {card.sources.map((source) => (
              <a
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-chip bg-accent px-4 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Full report at {source.name}
                <ExternalLink className="size-4" />
              </a>
            ))}
            <ArticleReaderLauncher cards={[card, ...related]} startIndex={0} />
          </div>

          {card.game && card.game_label && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
              <GameBadge
                slug={card.game}
                label={card.game_label}
                className="font-bold text-foreground hover:text-accent"
              />
              <FollowButton game={{ slug: card.game, label: card.game_label }} />
            </div>
          )}

          {card.platform_tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {card.platform_tags.map((p) => (
                <PlatformChip key={p} platform={p} />
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <PageActions page={`/news/${card.slug}`} />
            <ShareButtons url={url} title={card.headline} />
          </div>
        </div>
      </article>

      {card.category === "reviews" && card.game && card.game_label && (
        <LazySection id="reviews" title={`Player reviews of ${card.game_label}`}>
          <PlayerReviews slug={card.game} label={card.game_label} />
        </LazySection>
      )}
      <LazySection id="comments" title="Comments">
        <CommentThread page={`/news/${card.slug}`} />
      </LazySection>

      <section className="mt-14">
        <h2 className="headline mb-4 text-2xl text-foreground">Read next</h2>
        <CardGrid cards={related.slice(0, RELATED_SHOWN)} />
      </section>
    </div>
  );
}

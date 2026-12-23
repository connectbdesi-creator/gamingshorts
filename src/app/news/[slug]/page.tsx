import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryBadge } from "@/components/cards/category-badge";
import { NewsCard } from "@/components/cards/news-card";
import { PlatformChip } from "@/components/cards/platform-chip";
import { UncheckedNote } from "@/components/cards/unchecked-note";
import { Comments } from "@/components/comments/comments";
import { RelativeTime } from "@/components/format/relative-time";
import { GameBadge } from "@/components/games/game-badge";
import { StoryArt } from "@/components/media/story-art";
import { ArticleReaderLauncher } from "@/components/reader/article-reader-launcher";
import { JsonLd } from "@/components/seo/json-ld";
import { ShareButtons } from "@/components/share/share-buttons";
import { getCategory } from "@/lib/categories";
import { getAllCards, getCard, getRelatedCards } from "@/lib/cards";
import { formatSourceNames } from "@/lib/format";
import { getSiteUrl, pageAlternates, SITE_NAME } from "@/lib/site";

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
    title: card.headline,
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
        author: { "@type": "Organization", name: SITE_NAME },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          logo: { "@type": "ImageObject", url: `${getSiteUrl()}/icon-512.png` },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: getSiteUrl() },
          {
            "@type": "ListItem",
            position: 2,
            name: categoryInfo?.label ?? card.category,
            item: `${getSiteUrl()}/category/${card.category}`,
          },
          { "@type": "ListItem", position: 3, name: card.headline, item: url },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <JsonLd data={jsonLd} />

      <div className="relative">
        <StoryArt card={card} size="lg" className="aspect-[16/9] w-full rounded-card" />
        <div className="absolute left-3 top-3">
          <CategoryBadge category={card.category} />
        </div>
      </div>

      <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground">
        {card.headline}
      </h1>

      {card.game && card.game_label && (
        <div className="mt-2">
          <GameBadge
            slug={card.game}
            label={card.game_label}
            className="text-sm font-semibold text-accent hover:text-accent-hover"
          />
        </div>
      )}

      <p className="mt-2 text-sm text-foreground-subtle">
        {formatSourceNames(card.sources)} · <RelativeTime dateStr={card.published_at} />
      </p>

      <p className="mt-4 text-base leading-relaxed text-foreground-muted">
        {card.summary}
      </p>

      {!card.checked && <UncheckedNote />}

      {card.platform_tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {card.platform_tags.map((p) => (
            <PlatformChip key={p} platform={p} />
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap gap-2">
          {card.sources.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center rounded-chip bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              {card.sources.length > 1 ? `Read at ${source.name} →` : "Read full story →"}
            </a>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 border-y border-border py-3">
        <ShareButtons url={url} title={card.headline} />
      </div>

      <div className="mt-6">
        <ArticleReaderLauncher cards={[card, ...related]} startIndex={0} />
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-foreground">More stories</h2>
        <div className="grid gap-x-4 sm:grid-cols-3">
          {related.slice(0, RELATED_SHOWN).map((c) => (
            <NewsCard key={c.id} card={c} />
          ))}
        </div>
      </section>

      <Comments term={card.slug} />
    </div>
  );
}

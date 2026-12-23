import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { NoStories } from "@/components/cards/no-stories";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { getPlatform, PLATFORMS } from "@/lib/platforms";
import { isListIndexable, NOINDEX } from "@/lib/indexing";
import { listPageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

type Props = { params: Promise<{ platform: string }> };

function describe(label: string) {
  return `The latest ${label} game news, leaks, releases and reviews, in 60 words or fewer per story.`;
}

export function generateStaticParams() {
  return PLATFORMS.map((p) => ({ platform: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { platform } = await params;
  const info = getPlatform(platform);
  if (!info) return {};

  return {
    ...pageMetadata({ title: info.title, description: describe(info.label), pathname: `/platform/${platform}` }),
    ...(isListIndexable(getAllCards().filter((c) => c.platform_tags.includes(info.slug))) ? {} : NOINDEX),
  };
}

export default async function PlatformPage({ params }: Props) {
  const { platform } = await params;
  const info = getPlatform(platform);
  if (!info) notFound();

  const cards = getAllCards().filter((c) => c.platform_tags.includes(info.slug)).slice(0, LIST_LIMIT);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={listPageSchema(info.title, describe(info.label), `/platform/${platform}`, cards)} />
      <h1 className="headline text-4xl text-foreground">{info.title}</h1>
      <p className="mb-5 mt-2 max-w-2xl text-foreground-muted">{describe(info.label)}</p>
      {cards.length > 0 ? (
        <FilterableCardGrid cards={cards} showCategoryTabs showPlatformFilter={false} />
      ) : (
        <NoStories label={info.label} />
      )}
    </div>
  );
}

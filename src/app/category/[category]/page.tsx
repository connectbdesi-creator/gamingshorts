import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { NoStories } from "@/components/cards/no-stories";
import { ComingUp } from "@/components/home/coming-up";
import { JsonLd } from "@/components/seo/json-ld";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { indexWhenReviewed, listPageSchema } from "@/lib/schema";
import { pageAlternates } from "@/lib/site";

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const info = getCategory(category);
  if (!info) return {};

  return {
    title: info.label,
    description: info.description,
    ...indexWhenReviewed(getAllCards().filter((c) => c.category === category)),
    alternates: pageAlternates(`/category/${category}`),
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const info = getCategory(category);
  if (!info) notFound();

  const cards = getAllCards().filter((c) => c.category === category).slice(0, LIST_LIMIT);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={listPageSchema(info.label, info.description, `/category/${category}`, cards)} />
      <h1 className="headline text-4xl text-foreground">{info.label}</h1>
      <p className="mb-5 mt-2 max-w-2xl text-foreground-muted">{info.description}</p>
      {cards.length > 0 ? <FilterableCardGrid cards={cards} /> : <NoStories label={info.shortLabel.toLowerCase()} />}
      {category === "upcoming" && (
        <div className="mt-12 max-w-2xl">
          <ComingUp limit={10} />
        </div>
      )}
    </div>
  );
}

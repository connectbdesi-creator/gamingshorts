import type { Metadata } from "next";
import Link from "next/link";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { listPageSchema } from "@/lib/schema";
import { pageAlternates } from "@/lib/site";

const TITLE = "Latest Gaming News";
const DESCRIPTION =
  "The latest video game news for PC, PlayStation, Xbox, Nintendo and mobile, in 60 words or fewer per story.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: pageAlternates("/news"),
};

export default function NewsPage() {
  const cards = getAllCards().slice(0, LIST_LIMIT);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={listPageSchema(TITLE, DESCRIPTION, "/news", cards)} />
      <h1 className="headline text-4xl text-foreground">{TITLE}</h1>
      <p className="mb-5 mt-2 max-w-2xl text-foreground-muted">Every game and every platform, newest first.</p>
      <FilterableCardGrid cards={cards} showCategoryTabs />
      <Link href="/archive" className="mt-8 inline-block text-sm font-semibold text-accent hover:text-accent-hover">
        Browse all stories
      </Link>
    </div>
  );
}

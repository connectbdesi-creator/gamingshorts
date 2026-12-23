import type { Metadata } from "next";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { JsonLd } from "@/components/seo/json-ld";
import { getTrendingCards } from "@/lib/cards";
import { listPageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

const TITLE = "Trending Gaming News";
const DESCRIPTION = "The biggest video game news right now on every platform, ranked by how much people care and how new it is.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/trending" });

export default function TrendingPage() {
  const cards = getTrendingCards();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={listPageSchema(TITLE, DESCRIPTION, "/trending", cards)} />
      <h1 className="mb-4 headline text-4xl text-foreground">{TITLE}</h1>
      <FilterableCardGrid cards={cards} showCategoryTabs />
    </div>
  );
}

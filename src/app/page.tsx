import type { Metadata } from "next";
import Link from "next/link";
import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { getAllCards, LIST_LIMIT } from "@/lib/cards";
import { pageAlternates } from "@/lib/site";

export const metadata: Metadata = {
  alternates: pageAlternates("/"),
};

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-foreground">Latest gaming news</h1>
      <FilterableCardGrid cards={getAllCards().slice(0, LIST_LIMIT)} showCategoryTabs />
      <Link href="/archive" className="mt-4 inline-block text-sm font-medium text-accent hover:text-accent-hover">
        Browse all stories →
      </Link>
    </div>
  );
}

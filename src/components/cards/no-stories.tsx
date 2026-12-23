import { FilterableCardGrid } from "@/components/cards/filterable-card-grid";
import { getAllCards } from "@/lib/cards";

/** A platform or category page before its first story: the latest news from everywhere else. */
export function NoStories({ label }: { label: string }) {
  return (
    <>
      <p className="mb-10 text-foreground">No {label} stories yet. The first one will show up here.</p>
      <h2 className="headline mb-4 text-2xl text-foreground">Latest from everywhere else</h2>
      <FilterableCardGrid cards={getAllCards().slice(0, 6)} showPlatformFilter={false} />
    </>
  );
}

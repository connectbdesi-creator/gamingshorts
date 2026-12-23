import type { Metadata } from "next";
import Link from "next/link";
import { StoryList } from "@/components/cards/story-list";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, getArchiveMonths } from "@/lib/cards";
import { formatMonth } from "@/lib/format";
import { listPageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

const TITLE = "All Gaming News Stories";
const DESCRIPTION = "Every gaming news story we have published, month by month, each in 60 words or fewer.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, pathname: "/archive" });

/** The newest month in full, then links to the older ones. */
export default function ArchivePage() {
  const [newest, ...older] = getArchiveMonths();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <JsonLd data={listPageSchema(TITLE, DESCRIPTION, "/archive", getAllCards())} />
      <h1 className="headline text-4xl text-foreground">All stories</h1>
      {newest && (
        <section className="mt-6">
          <h2 className="headline mb-2 text-2xl text-foreground">
            <Link href={`/archive/${newest.month}`} className="hover:text-accent">{formatMonth(newest.month)}</Link>
          </h2>
          <StoryList cards={getAllCards().filter((c) => c.published_at.startsWith(newest.month))} />
        </section>
      )}
      {older.length > 0 && (
        <section className="mt-12">
          <h2 className="headline mb-2 text-2xl text-foreground">Older</h2>
          <ul className="flex flex-col divide-y divide-border">
            {older.map(({ month, count }) => (
              <li key={month} className="flex items-baseline justify-between py-3">
                <Link href={`/archive/${month}`} className="font-medium text-foreground hover:text-accent">
                  {formatMonth(month)}
                </Link>
                <span className="text-sm text-foreground-subtle">
                  {count} {count === 1 ? "story" : "stories"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

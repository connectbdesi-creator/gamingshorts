import type { Metadata } from "next";
import Link from "next/link";
import { getArchiveMonths } from "@/lib/cards";
import { formatMonth } from "@/lib/format";
import { pageAlternates } from "@/lib/site";

export const metadata: Metadata = {
  title: "All stories",
  description: "Every gaming story we have published, by month.",
  alternates: pageAlternates("/archive"),
};

export default function ArchivePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="mb-4 headline text-4xl text-foreground">All stories</h1>
      <ul className="flex flex-col divide-y divide-border">
        {getArchiveMonths().map(({ month, count }) => (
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
    </div>
  );
}

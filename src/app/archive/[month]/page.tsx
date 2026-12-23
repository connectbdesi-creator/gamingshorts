import type { Metadata } from "next";
import { StoryList } from "@/components/cards/story-list";
import { getAllCards, getArchiveMonths } from "@/lib/cards";
import { formatMonth } from "@/lib/format";
import { pageAlternates } from "@/lib/site";

type Props = { params: Promise<{ month: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getArchiveMonths().map(({ month }) => ({ month }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month } = await params;
  return {
    title: `Gaming news, ${formatMonth(month)}`,
    description: `Every gaming story we published in ${formatMonth(month)}.`,
    alternates: pageAlternates(`/archive/${month}`),
  };
}

export default async function ArchiveMonthPage({ params }: Props) {
  const { month } = await params;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold text-foreground">{formatMonth(month)}</h1>
      <StoryList cards={getAllCards().filter((c) => c.published_at.startsWith(month))} />
    </div>
  );
}

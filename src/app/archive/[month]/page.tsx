import type { Metadata } from "next";
import { StoryList } from "@/components/cards/story-list";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllCards, getArchiveMonths } from "@/lib/cards";
import { formatMonth } from "@/lib/format";
import { listPageSchema } from "@/lib/schema";
import { pageMetadata } from "@/lib/site";

type Props = { params: Promise<{ month: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getArchiveMonths().map(({ month }) => ({ month }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month } = await params;
  return pageMetadata(describe(month));
}

function describe(month: string) {
  const name = formatMonth(month);
  return {
    title: `Gaming News, ${name}`,
    description: `Every gaming news story we published in ${name}, each in 60 words or fewer with a link to the original report.`,
    pathname: `/archive/${month}`,
  };
}

export default async function ArchiveMonthPage({ params }: Props) {
  const { month } = await params;
  const cards = getAllCards().filter((c) => c.published_at.startsWith(month));
  const { title, description, pathname } = describe(month);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <JsonLd data={listPageSchema(title, description, pathname, cards)} />
      <h1 className="mb-4 headline text-4xl text-foreground">{title}</h1>
      <StoryList cards={cards} />
    </div>
  );
}

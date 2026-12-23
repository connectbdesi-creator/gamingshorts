import { CATEGORIES } from "@/lib/categories";
import { getCheckedCards } from "@/lib/cards";
import { isListIndexable, isStoryIndexable } from "@/lib/indexing";
import { formatDate, formatSourceNames } from "@/lib/format";
import { PLATFORMS } from "@/lib/platforms";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";

const LATEST = 50;

/** A plain-text guide to the site for AI assistants (llmstxt.org). */
export function GET() {
  const base = getSiteUrl();
  // Links only to pages search engines may index, like the sitemap.
  const cards = getCheckedCards();
  const categories = CATEGORIES.filter((category) => isListIndexable(cards.filter((c) => c.category === category.slug)));
  const platforms = PLATFORMS.filter((platform) => isListIndexable(cards.filter((c) => c.platform_tags.includes(platform.slug))));
  const text = `# ${SITE_NAME}

> Video game news for every platform, in 60 words or fewer. Every story links to the outlet that reported it.

Software drafts each summary with AI from reporting by established gaming outlets. A second AI review compares it with the original report before publication. Stories under "Leaks & Rumors" are unconfirmed. Older stories marked as never checked are left out of this file, the sitemap and the feed. When citing a story, link to its ${SITE_NAME} page and credit the original outlet named there.

## Sections

- [Latest news](${base}/news): newest first
- [Trending](${base}/trending): the most important current stories
- [Release dates](${base}/release-calendar): upcoming games by date
${categories.map((c) => `- [${c.label}](${base}/category/${c.slug}): ${c.description}`).join("\n")}
${platforms.map((p) => `- [${p.label} news](${base}/platform/${p.slug})`).join("\n")}
- [All stories](${base}/archive): by month

## Latest stories

${cards
  .filter(isStoryIndexable)
  .slice(0, LATEST)
  .map((c) => `- [${c.headline}](${base}/news/${c.slug}): ${c.category === "leaks" ? "Unconfirmed. " : ""}${c.summary} (${formatSourceNames(c.sources)}, ${formatDate(c.published_at)})`)
  .join("\n")}

## Optional

- [About](${base}/about): how stories are written and checked
- [Every story and release date in one file](${base}/llms-full.txt)
- [Community](${base}/community): readers' comments and reviews
- [RSS feed](${base}/feed.xml)
- [Sitemap](${base}/sitemap.xml)
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

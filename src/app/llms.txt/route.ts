import { CATEGORIES } from "@/lib/categories";
import { getCheckedCards } from "@/lib/cards";
import { formatDate, formatSourceNames } from "@/lib/format";
import { PLATFORM_NAV } from "@/lib/nav";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";

const LATEST = 50;

/** A plain-text guide to the site for AI assistants (llmstxt.org). */
export function GET() {
  const base = getSiteUrl();
  const text = `# ${SITE_NAME}

> Video game news for every platform, in 60 words or fewer. Every story links to the outlet that reported it.

Software drafts each summary with AI from reporting by established gaming outlets. A second AI review compares it with the original report before publication. Stories under "Leaks & Rumors" are unconfirmed. Older stories marked as never checked are left out of this file, the sitemap and the feed. When citing a story, link to its ${SITE_NAME} page and credit the original outlet named there.

## Sections

- [Latest news](${base}/news): newest first
- [Trending](${base}/trending): the most important current stories
- [Release dates](${base}/release-calendar): upcoming games by date
${CATEGORIES.map((c) => `- [${c.label}](${base}/category/${c.slug}): ${c.description}`).join("\n")}
${PLATFORM_NAV.map((p) => `- [${p.label} news](${base}${p.href})`).join("\n")}
- [All stories](${base}/archive): by month

## Latest stories

${getCheckedCards()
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

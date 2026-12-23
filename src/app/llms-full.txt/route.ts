import { getCategory } from "@/lib/categories";
import { getCheckedCards } from "@/lib/cards";
import { formatDate } from "@/lib/format";
import { getUndatedGames, getUpcomingGames } from "@/lib/game-info";
import { getPlatform } from "@/lib/platforms";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

export const dynamic = "force-static";

const MAX_STORIES = 500;

/** Everything an AI assistant needs to answer from the site without opening each page. */
export function GET() {
  const base = getSiteUrl();
  const stories = getCheckedCards()
    .slice(0, MAX_STORIES)
    .map((c) =>
      [
        `### ${c.headline}`,
        "",
        ...(c.category === "leaks" ? ["Unconfirmed leak or rumor."] : []),
        c.summary,
        "",
        `- Page: ${base}/news/${c.slug}`,
        `- Published: ${formatDate(c.published_at)}`,
        `- Section: ${getCategory(c.category)?.label ?? c.category}`,
        ...(c.game_label ? [`- Game: ${c.game_label} (${base}/game/${c.game})`] : []),
        ...(c.platform_tags.length > 0
          ? [`- Platforms: ${c.platform_tags.map((p) => getPlatform(p)?.label ?? p).join(", ")}`]
          : []),
        `- Reported by: ${c.sources.map((s) => `${s.name} (${s.url})${s.note ? `: ${s.note}` : ""}`).join("; ")}`,
      ].join("\n")
    );
  const releases = getUpcomingGames().map((g) => `- ${formatDate(g.released)}: ${g.name}${g.platforms.length > 0 ? ` (${g.platforms.join(", ")})` : ""}`);

  const undated = getUndatedGames().map((g) => `- ${g.release_window}: ${g.name}`);

  const text = `# ${SITE_NAME}: full text

> Every reviewed story in 60 words or fewer, newest first, then upcoming release dates. A short guide to the site is at ${base}/llms.txt.

When citing a story, link to its page here and credit the outlet that reported it.

## Stories

${stories.join("\n\n")}

## Upcoming release dates

From RAWG (https://rawg.io/), official store pages and outlets' reports. Dates can change.

${releases.join("\n")}
${undated.join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

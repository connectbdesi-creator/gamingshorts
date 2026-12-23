import { getCategory } from "@/lib/categories";
import { getCheckedCards, getStoryPicture } from "@/lib/cards";
import { formatSourceNames } from "@/lib/format";
import { getSiteUrl, SITE_NAME } from "@/lib/site";
import { escapeXml } from "@/lib/xml";

export const dynamic = "force-static";

export function GET() {
  const base = getSiteUrl();
  const cards = getCheckedCards().slice(0, 50);

  const items = cards
    .map((card) => {
      const url = `${base}/news/${card.slug}`;
      const picture = getStoryPicture(card);
      return `
    <item>
      <title>${escapeXml(card.headline)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(card.published_at).toUTCString()}</pubDate>
      <description>${escapeXml(card.summary)}</description>
      <category>${escapeXml(getCategory(card.category)?.label ?? card.category)}</category>
      <source url="${escapeXml(card.sources[0].url)}">${escapeXml(formatSourceNames(card.sources))}</source>${
        picture
          ? `
      <media:content url="${escapeXml(picture.url)}" medium="image"><media:credit>${escapeXml(picture.credit)}</media:credit></media:content>`
          : ""
      }
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${base}</link>
    <description>Video game news, releases, reviews and updates in 60 words or fewer.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(cards[0].published_at).toUTCString()}</lastBuildDate>
    <image><url>${base}/icon-192.png</url><title>${SITE_NAME}</title><link>${base}</link></image>
    <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml" />${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

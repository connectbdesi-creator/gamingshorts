import { getCheckedCards } from "@/lib/cards";
import { isWithinHours } from "@/lib/format";
import { isStoryIndexable } from "@/lib/indexing";
import { getSiteUrl, SITE_NAME } from "@/lib/site";
import { escapeXml } from "@/lib/xml";

export const dynamic = "force-static";

/** Google News reads stories from the last two days here. */
export function GET() {
  const urls = getCheckedCards()
    .filter((c) => isStoryIndexable(c) && isWithinHours(c.published_at, 48))
    .map(
      (c) => `
  <url>
    <loc>${getSiteUrl()}/news/${c.slug}</loc>
    <news:news>
      <news:publication><news:name>${escapeXml(SITE_NAME)}</news:name><news:language>en</news:language></news:publication>
      <news:publication_date>${c.published_at}</news:publication_date>
      <news:title>${escapeXml(c.headline)}</news:title>
    </news:news>
  </url>`
    )
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

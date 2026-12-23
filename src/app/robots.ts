import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-static";

/**
 * Everyone may read the site, and assistants that answer questions are welcome to quote it. They are named because
 * some only look for their own name. One shared group: a crawler with a group of its own ignores the "*" rules.
 */
const CRAWLERS = [
  "*",
  "Googlebot",
  "Google-Extended",
  "Bingbot",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
  "meta-externalagent",
  "Amazonbot",
  "DuckAssistBot",
  "MistralAI-User",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();

  return {
    rules: {
      userAgent: CRAWLERS,
      allow: "/",
      disallow: "/api/",
    },
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`],
  };
}

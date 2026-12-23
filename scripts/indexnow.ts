// Tells Bing, and the search engines that share its index, about new stories. Run it after a deploy.
import fs from "node:fs";
import path from "node:path";
import { getSiteUrl } from "../src/lib/site";
import { isStoryIndexable } from "../src/lib/indexing";
import type { Card } from "../src/types/card";

/** Public on purpose: the file of the same name in public/ proves the site is ours. */
const KEY = "c2fd20d65ec59c25835e47d5745e01d4";
const RECENT_MS = 24 * 60 * 60 * 1000;

async function main() {
  const base = getSiteUrl();
  const cards = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "cards.json"), "utf8")) as Card[];
  const fresh = cards.filter((c) => isStoryIndexable(c) && Date.now() - Date.parse(c.updated_at ?? c.published_at) < RECENT_MS);
  if (fresh.length === 0) return console.log("No new stories to announce.");

  const urls = new Set([base, `${base}/news`]);
  for (const card of fresh) {
    urls.add(`${base}/news/${card.slug}`);
    urls.add(`${base}/category/${card.category}`);
    if (card.game) urls.add(`${base}/game/${card.game}`);
  }
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(base).host, key: KEY, urlList: [...urls] }),
  });
  if (!response.ok) throw new Error(`IndexNow answered ${response.status}`);
  console.log(`Announced ${urls.size} pages.`);
}

// A search engine being down is no reason to fail a deploy that already happened.
main().catch((err) => console.error("IndexNow failed:", (err as Error).message));

// Reads every feed in sources.ts and fails if one is gone, empty or stale.
import { parser, webAddress } from "./lib/gather";
import { RSS_SOURCES, type RssSource } from "./sources";

const STALE_DAYS = 21;

async function check({ name, url }: RssSource): Promise<{ name: string; ok: boolean; note: string }> {
  try {
    const { items } = await parser.parseURL(url);
    const usable = items.filter((item) => webAddress(item.link, url));
    const newest = Math.max(...usable.map((item) => Date.parse(item.isoDate ?? "")).filter(Number.isFinite));
    if (usable.length === 0 || !Number.isFinite(newest)) return { name, ok: false, note: "no dated stories with a link" };
    const days = Math.floor((Date.now() - newest) / 86_400_000);
    return { name, ok: days <= STALE_DAYS, note: `${usable.length} stories, newest ${days} days old: ${usable[0].title}` };
  } catch (err) {
    return { name, ok: false, note: (err as Error).message };
  }
}

async function main() {
  const results = await Promise.all(RSS_SOURCES.map(check));
  for (const { name, ok, note } of results) console.log(`${ok ? "ok    " : "FAILED"} ${name}: ${note}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed} of ${results.length} feeds work.`);
  // Some feeds keep their connection open, which would hold the process.
  process.exit(failed > 0 ? 1 : 0);
}

main();

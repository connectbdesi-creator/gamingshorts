// Loads every published story's and upcoming game's picture the way a visitor's browser would, and fails if one, or its small copy, is missing or too big.
import { getAllCards, getStoryPicture } from "../src/lib/cards";
import { getUndatedGames, getUpcomingGames } from "../src/lib/game-info";
import { smallImage } from "../src/lib/images";
import { getSiteUrl } from "../src/lib/site";

/** Bigger pictures make the page slow, above all on phones. */
const MAX_KB = 1000;

async function check(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36", Referer: `${getSiteUrl()}/` },
      signal: AbortSignal.timeout(20_000),
    });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.startsWith("image/")) return `${response.status} ${type}`;
    const kb = Math.round((await response.arrayBuffer()).byteLength / 1024);
    if (kb > MAX_KB) return `${kb} KB is too big`;
    console.log(`ok     ${kb} KB ${url}`);
    return null;
  } catch (err) {
    return (err as Error).message;
  }
}

async function checkBoth(url: string): Promise<string | null> {
  const small = smallImage(url);
  const smallProblem = small === url ? null : await check(small);
  return (await check(url)) ?? (smallProblem && `small copy: ${smallProblem}`);
}

async function main() {
  let failed = 0;
  for (const card of getAllCards()) {
    const picture = getStoryPicture(card);
    const problem = picture ? await checkBoth(picture.url) : "no picture";
    if (!problem) continue;
    failed++;
    console.log(`FAILED ${card.slug}: ${problem} ${picture?.url ?? ""}`);
  }
  console.log(`${getAllCards().length - failed} of ${getAllCards().length} pictures load.`);
  for (const game of [...getUpcomingGames(), ...getUndatedGames()]) {
    const problem = game.image ? await checkBoth(game.image.url) : null;
    if (!problem) continue;
    failed++;
    console.log(`FAILED release calendar, ${game.name}: ${problem} ${game.image?.url}`);
  }
  if (failed > 0) process.exit(1);
}

main();

// The only way a story gets published.
//
//   pnpm review                  list the stories waiting for review
//   pnpm review decisions.json   apply decisions, all or none
//
// decisions.json: [{ "id": "...", "action": "approve" | "reject", ...edits }]
// where edits are any of headline, summary, category, platform_tags, game_label.
// Also works on published stories that were never checked.
import fs from "node:fs";
import { isValidCategory, sanitizePlatformTags } from "./ingest/card-schema";
import { isSameHeadline } from "./ingest/lib/copy-check";
import { CARDS_PATH, PENDING_PATH, readJson, writeJson } from "./ingest/lib/io";
import { gameLabel, gameSlug } from "@/lib/game-names";
import { MAX_SUMMARY_WORDS, countWords, type Card, type PendingStory } from "@/types/card";

interface Decision {
  id: string;
  action: "approve" | "reject";
  headline?: string;
  summary?: string;
  category?: string;
  platform_tags?: string[];
  game_label?: string | null;
}

const cards = readJson<Card[]>(CARDS_PATH, []);
const pending = readJson<PendingStory[]>(PENDING_PATH, []);

function list() {
  for (const { card, source_headlines, flags } of pending) {
    console.log(`\n${card.id}  [${card.category}]${card.game_label ? ` ${card.game_label}` : ""}`);
    console.log(`  ${card.headline}\n  ${card.summary}`);
    card.sources.forEach((s, i) => console.log(`  - ${s.name}: ${source_headlines[i] ?? ""} ${s.url}`));
    for (const flag of flags) console.log(`  ! ${flag}`);
  }
  console.log(`\n${pending.length} waiting, ${cards.filter((c) => !c.checked).length} published but never checked.`);
}

function applyEdits(card: Card, d: Decision): Card {
  if (d.category !== undefined && !isValidCategory(d.category)) throw new Error(`${d.id}: unknown category`);
  const label = d.game_label === undefined ? card.game_label : d.game_label;
  const edited: Card = {
    ...card,
    headline: (d.headline ?? card.headline).trim(),
    summary: (d.summary ?? card.summary).trim(),
    category: (d.category as Card["category"]) ?? card.category,
    platform_tags: d.platform_tags ? sanitizePlatformTags(d.platform_tags) : card.platform_tags,
    game: label ? gameSlug(label) : null,
    game_label: label ? gameLabel(label) : null,
    checked: true,
  };
  if (!edited.headline || !edited.summary) throw new Error(`${d.id}: headline and summary are required`);
  if (countWords(edited.summary) > MAX_SUMMARY_WORDS) {
    throw new Error(`${d.id}: summary is over ${MAX_SUMMARY_WORDS} words`);
  }
  return edited;
}

function apply(decisions: Decision[]) {
  const now = Date.now();
  const published = new Map(cards.map((c) => [c.id, c]));
  const waiting = new Map(pending.map((s) => [s.card.id, s]));

  decisions.forEach((d, i) => {
    if (d.action !== "approve" && d.action !== "reject") throw new Error(`${d.id}: unknown action`);
    const story = waiting.get(d.id);
    const old = published.get(d.id);

    if (story) {
      if (d.action === "approve") {
        if (story.flags.length > 0 && (!d.headline || !d.summary)) {
          throw new Error(`${d.id}: flagged (${story.flags.join("; ")}), so it needs a new headline and summary`);
        }
        const card = applyEdits(story.card, d);
        if (story.source_headlines.some((h) => isSameHeadline(h, card.headline))) {
          throw new Error(`${d.id}: headline repeats the source's`);
        }
        // Published now, not when the outlet ran it. Keeps the order of the decisions.
        published.set(d.id, { ...card, published_at: new Date(now - i * 1000).toISOString() });
      }
      waiting.delete(d.id);
    } else if (old && !old.checked) {
      if (d.action === "approve") published.set(d.id, applyEdits(old, d));
      else published.delete(d.id);
    } else {
      throw new Error(`${d.id}: not waiting for review`);
    }
  });

  writeJson(
    CARDS_PATH,
    Array.from(published.values()).sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
  );
  writeJson(PENDING_PATH, Array.from(waiting.values()));
  const approved = decisions.filter((d) => d.action === "approve").length;
  console.log(`${approved} approved, ${decisions.length - approved} rejected, ${waiting.size} still waiting.`);
}

const file = process.argv[2];
if (file) apply(JSON.parse(fs.readFileSync(file, "utf8")) as Decision[]);
else list();

// The only way a story gets published.
//
//   pnpm review                  list the stories waiting for review
//   pnpm review decisions.json   apply decisions, all or none
//
// decisions.json: [{ "id": "...", "action": "approve" | "reject", ...edits }]
// where edits are any of headline, summary, category, platform_tags, game_label,
// sources, image. A story needs an image ({ url, credit, credit_url }) unless RAWG has
// a picture of its game: see "Pictures" in README.md. A story of our own, such as one from a member's tip, has no id:
// { "action": "add", "headline", "summary", "category", "sources": [{ "name", "url" }], ... }
// "lead": true marks the day's biggest story, which goes first on the homepage while it is fresh. One a day.
// Each source can carry a "note": what that report adds, in our own words. A story from one outlet is published but
// kept out of search until a second outlet covers it (src/lib/indexing.ts).
// { "action": "update", "id", ...edits } corrects a published story or adds outlets to it. Its address stays the same.
// Approve and reject also work on published stories that were never checked.
import fs from "node:fs";
import { isValidCategory, sanitizePlatformTags } from "./ingest/card-schema";
import { isSameHeadline } from "./ingest/lib/copy-check";
import { CARDS_PATH, PENDING_PATH, readJson, writeJson } from "./ingest/lib/io";
import { hashId, slugify } from "./ingest/slugify";
import { getGameImages } from "@/lib/game-info";
import { gameLabel, gameSlug } from "@/lib/game-names";
import { MAX_NOTE_WORDS, MAX_SUMMARY_WORDS, countWords, type Card, type CardImage, type CardSource, type PendingStory } from "@/types/card";

interface Decision {
  id?: string;
  action: "approve" | "reject" | "add" | "update";
  headline?: string;
  summary?: string;
  category?: string;
  platform_tags?: string[];
  game_label?: string | null;
  sources?: CardSource[];
  image?: CardImage;
  lead?: true;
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
    sources: d.sources ?? card.sources,
    image: d.image ?? card.image,
    checked: true,
    ...(d.lead ? { lead: true as const } : {}),
  };
  if (!edited.headline || !edited.summary) throw new Error(`${d.id}: headline and summary are required`);
  if (countWords(edited.summary) > MAX_SUMMARY_WORDS) {
    throw new Error(`${d.id}: summary is over ${MAX_SUMMARY_WORDS} words`);
  }
  if (edited.sources.length === 0 || edited.sources.some((s) => !s.name || !/^https:\/\//.test(s.url))) {
    throw new Error(`${d.id}: every story needs a named source with an https address`);
  }
  if (edited.sources.some((s) => s.note && countWords(s.note) > MAX_NOTE_WORDS)) {
    throw new Error(`${d.id}: an outlet's note is over ${MAX_NOTE_WORDS} words`);
  }
  const { image } = edited;
  if (image && (!image.credit || ![image.url, image.credit_url].every((url) => /^https:\/\//.test(url)))) {
    throw new Error(`${edited.headline}: an image needs an https address, a credit and the page it comes from`);
  }
  if (!image && (!edited.game || getGameImages(edited.game).length === 0)) {
    throw new Error(`${edited.headline}: RAWG has no picture of this game, so the story needs an image`);
  }
  return edited;
}

/** What a story starts from when it didn't come through the pipeline. */
function blankCard(d: Decision): Card {
  if (!d.category) throw new Error("add: category is required");
  return {
    id: hashId(d.sources?.[0]?.url ?? ""),
    slug: "",
    headline: "",
    summary: "",
    category: "industry",
    platform_tags: [],
    sources: [],
    published_at: "",
    hype_signal: null,
    game: null,
    game_label: null,
    checked: true,
  };
}

function apply(decisions: Decision[]) {
  if (decisions.filter((d) => d.lead).length > 1) throw new Error("only one story can lead");
  const now = Date.now();
  const published = new Map(cards.map((c) => [c.id, c]));
  const waiting = new Map(pending.map((s) => [s.card.id, s]));

  decisions.forEach((d, i) => {
    // Published now, not when the outlet ran it. Keeps the order of the decisions.
    const publish = (card: Card) => {
      const slug = slugify(card.headline, new Set(Array.from(published.values(), (c) => c.slug)));
      published.set(card.id, { ...card, slug, published_at: new Date(now - i * 1000).toISOString() });
    };

    if (d.action === "add") {
      const card = applyEdits(blankCard(d), d);
      if (published.has(card.id)) throw new Error(`${card.sources[0].url}: already published`);
      publish(card);
      return;
    }
    if (d.action === "update") {
      const old = d.id ? published.get(d.id) : undefined;
      if (!old) throw new Error(`${d.id}: not published`);
      published.set(old.id, { ...applyEdits(old, d), updated_at: new Date(now).toISOString() });
      return;
    }
    if (d.action !== "approve" && d.action !== "reject") throw new Error(`${d.id}: unknown action`);
    if (!d.id) throw new Error(`${d.action}: id is required`);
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
        publish(card);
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
  const approved = decisions.filter((d) => d.action !== "reject").length;
  console.log(`${approved} published, ${decisions.length - approved} rejected, ${waiting.size} still waiting.`);
}

const file = process.argv[2];
if (file) apply(JSON.parse(fs.readFileSync(file, "utf8")) as Decision[]);
else list();

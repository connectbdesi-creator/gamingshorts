import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findCopiedRun, isSameHeadline } from "./lib/copy-check";
import { fetchGameInfo } from "./game-info";
import { isClearlyNotGaming, isNotNews } from "./relevance";
import { slugify } from "./slugify";
import { isOut, mergeCorrections } from "@/lib/game-info";
import { gameLabel, gameSlug, isOneGame } from "@/lib/game-names";
import { isStoryIndexable } from "@/lib/indexing";
import { rankByImportance } from "@/lib/scoring";
import type { Card } from "@/types/card";
import type { GameInfo } from "@/types/game-info";

test("every game's RAWG details are its own, not a similar game's", () => {
  const games = JSON.parse(readFileSync("data/games.json", "utf8")) as GameInfo[];
  assert.deepEqual(games.filter((g) => gameSlug(g.name) !== g.slug).map((g) => `${g.slug}: ${g.name}`), []);
});

test("our release dates win over RAWG's", () => {
  const rawg = { slug: "some-game", name: "Some Game", released: "2027-12-31", platforms: ["PC"], fetched_at: "2026-12-01" } as GameInfo;
  const source = { name: "Outlet", url: "https://example.com" };

  const [placeholder] = mergeCorrections([rawg], []);
  assert.equal(placeholder.released, null);
  assert.equal(placeholder.release_window, "2027");
  const now = new Date("2026-12-28");
  const [newYear] = mergeCorrections([{ ...rawg, released: "2027-01-01" }], [], now);
  assert.deepEqual([newYear.released, newYear.release_window], [null, "2027"]);
  const [farAway] = mergeCorrections([{ ...rawg, released: "2030-01-01" }], [], now);
  assert.deepEqual([farAway.released, farAway.release_window], [null, undefined]);
  const [dated] = mergeCorrections([rawg], [{ game: "Some Game", released: "2027-05-20", source }]);
  assert.equal(dated.released, "2027-05-20");
  assert.equal(dated.release_window, undefined);
  const [vague] = mergeCorrections([{ ...rawg, released: "2027-05-31" }], [{ game: "Some Game", window: "spring 2027", source }]);
  assert.equal(vague.released, null);
  assert.deepEqual(vague.platforms, ["PC"]);
  assert.equal(isOut(vague, new Date("2026-12-23")), false);
  const port = { game: "Some Game", featured: true, ports: [{ released: "2027-08-01", platforms: ["PlayStation 5"] }], source };
  const [ported] = mergeCorrections([rawg], [port], new Date("2027-07-31"));
  assert.equal(ported.featured, true);
  assert.deepEqual(ported.platforms, ["PC"]);
  const [portOut] = mergeCorrections([rawg], [port], new Date("2027-08-01"));
  assert.deepEqual(portOut.platforms, ["PC", "PlayStation 5"]);
  assert.equal(mergeCorrections([], [{ game: "New Game", released: "2027-01-14", source }])[0].slug, "new-game");
});

// Game pages put the note inside a sentence ("came out in Early Access on …"), so free text breaks it.
test("release date notes are only the two fixed phrases", () => {
  type Entry = { game: string; note?: string; ports?: { note?: string }[] };
  const dates = JSON.parse(readFileSync("data/release-dates.json", "utf8")) as Entry[];
  const wrong = dates.filter(
    (d) => (d.note ?? "Early Access") !== "Early Access" || d.ports?.some((p) => (p.note ?? "Full release") !== "Full release"),
  );
  assert.deepEqual(wrong.map((d) => d.game), []);
});

test("every spelling of a game leads to one page", () => {
  for (const name of ["GTA 6", "GTA VI", "Grand Theft Auto 6", "Grand Theft Auto VI"]) {
    assert.equal(gameSlug(name), "grand-theft-auto-6");
    assert.equal(gameLabel(name), "Grand Theft Auto VI");
  }
  assert.equal(gameSlug("FFXIV"), gameSlug("Final Fantasy 14"));
  assert.equal(gameSlug("Pokémon"), "pokemon");
});

test("letters that are not numerals are kept", () => {
  assert.equal(gameSlug("Mega Man X"), "mega-man-x");
  assert.equal(gameSlug("I Am Your Beast"), "i-am-your-beast");
  assert.equal(gameSlug("V Rising"), "v-rising");
});

test("copied wording is found, paraphrase is not", () => {
  const source = "Rockstar has confirmed that the next update will arrive on 12 January for all players.";
  assert.ok(findCopiedRun("The studio says the next update will arrive on 12 January, at last.", [source]));
  assert.equal(findCopiedRun("Players get the new patch on 12 January, Rockstar says.", [source]), null);
  assert.ok(isSameHeadline("Halo is ‘back’!", "Halo is 'back'"));
});

test("film news from gaming outlets is recognised", () => {
  assert.equal(isClearlyNotGaming({ title: "The movie tops the box office", content: "" }), true);
  assert.equal(isClearlyNotGaming({ title: "New DLC and a movie", content: "" }), false);
});

test("a repeated headline gets its own address", () => {
  assert.equal(slugify("Big News!", new Set(["big-news", "big-news-2"])), "big-news-3");
  assert.equal(slugify("Monster brawler GigaBash Mobile is now on iPhone, with Android crossplay", new Set()), "monster-brawler-gigabash-mobile-is-now-on-iphone-with-android");
  assert.equal(slugify("PGL Łódź", new Set()), "pgl-lodz");
});

test("guides, shopping posts and rankings are not news", () => {
  for (const headline of [
    "Attack on Titan 3 Best Gear: Predator, Paladin and New-Style",
    "How to find every safe in GTA 6",
    "Save 50% Off Hyrule Warriors: Age of Imprisonment",
    "Many Of 2026's Biggest Games Are On Sale On PS5 Right Now",
    "10 Worst Games of 2026 Revealed",
    "Black Clover: 7 Characters With Two Magic Attributes, Ranked",
  ])
    assert.equal(isNotNews(headline), true, headline);
  for (const headline of [
    "Mortal Shell II Surpasses One Million Sales",
    "Microsoft closes deal to buy studio",
    "Overwatch gets a new ranked mode",
    "Silksong expansion announced for 2027",
  ])
    assert.equal(isNotNews(headline), false, headline);
});

test("only stories covered by two outlets are offered to search engines", () => {
  const story = (names: string[], checked = true) =>
    ({ checked, sources: names.map((name) => ({ name, url: "https://example.com" })) }) as Card;
  assert.equal(isStoryIndexable(story(["Kotaku", "Gematsu"])), true);
  assert.equal(isStoryIndexable(story(["Kotaku", "Kotaku"])), false);
  assert.equal(isStoryIndexable(story(["Kotaku", "Gematsu"], false)), false);
});

test("the day's lead story goes first until the next day's stories arrive", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const story = (id: string, name: string, hoursAgo: number, lead?: true) =>
    ({ id, lead, sources: [{ name, url: "https://example.com" }], published_at: new Date(now - hoursAgo * 3_600_000).toISOString() }) as Card;
  const first = (cards: Card[]) => rankByImportance(cards, now)[0].id;
  assert.equal(first([story("small", "IGN", 1), story("lead", "Meduza", 1, true)]), "lead");
  assert.equal(first([story("today", "Meduza", 0), story("yesterday", "IGN", 24, true)]), "today");
});

test("an older game of the same name lends nothing to the new one", () => {
  const rawg = { ...mergeCorrections([], [{ game: "Terranigma", source: { name: "Steam", url: "https://example.com" } }])[0], released: "1996-12-01", genres: ["RPG"], background_image: "https://example.com/old.jpg" };
  const ours = { game: "Terranigma", released: "2027-01-14", source: { name: "Steam", url: "https://example.com" } };

  const [remake] = mergeCorrections([rawg], [ours]);
  assert.deepEqual([remake.released, remake.genres, remake.background_image], ["2027-01-14", [], null]);
  const [window] = mergeCorrections([rawg], [{ ...ours, released: undefined, window: "summer 2027" }]);
  assert.deepEqual(window.genres, []);
  const [fullRelease] = mergeCorrections([rawg], [{ ...ours, rawg_date_is_early_access: true }]);
  assert.deepEqual(fullRelease.genres, ["RPG"]);
  const [standIn] = mergeCorrections([{ ...rawg, released: "2025-12-31" }], [ours]);
  assert.deepEqual(standIn.genres, ["RPG"]);
});

test("series, devices and studios never get an unrelated game's details", async (t) => {
  const source = { name: "Xbox", url: "https://example.com" };
  const rawg = { ...mergeCorrections([], [{ game: "Fallout", source }])[0], released: "2021-05-27", genres: ["RPG"] };
  const halo = { ...rawg, slug: "halo", name: "Halo" };
  assert.deepEqual(mergeCorrections([halo, rawg], []).map((g) => g.slug), ["fallout"]);
  assert.deepEqual(mergeCorrections([halo], [{ game: "Halo", source }])[0].genres, []);

  const key = process.env.RAWG_API_KEY;
  process.env.RAWG_API_KEY = "test";
  t.after(() => (key === undefined ? delete process.env.RAWG_API_KEY : (process.env.RAWG_API_KEY = key)));
  const search = t.mock.method(globalThis, "fetch", async () => Response.json({ results: [{ id: 1, name: "Halo" }] }));
  assert.equal(await fetchGameInfo("halo", "Halo"), null);
  assert.equal(search.mock.callCount(), 0);

  const games = JSON.parse(readFileSync("data/games.json", "utf8")) as GameInfo[];
  assert.deepEqual(games.filter((g) => !isOneGame(g.slug)).map((g) => g.name), []);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { findCopiedRun, isSameHeadline } from "./lib/copy-check";
import { isClearlyNotGaming } from "./relevance";
import { slugify } from "./slugify";
import { gameLabel, gameSlug } from "@/lib/game-names";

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
});

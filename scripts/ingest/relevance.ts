const GAMING_KEYWORDS = [
  "game", "gaming", "gamer", "playstation", "xbox", "nintendo", "switch", "steam", "epic games",
  "esports", "dlc", "patch", "developer", "publisher", "console", "multiplayer", "single-player",
  "rpg", "fps", "mmo", "playtest", "beta", "early access", "speedrun", "modding",
];
const NON_GAMING_KEYWORDS = [
  "movie", "film", "box office", "tv show", "television series", "streaming series",
  "streaming platform", "streaming service", "series finale", "renewed for season", "showrunner",
  "actor", "actress", "album", "concert", "musician", "theme park", "celebrity", "red carpet",
  "comic book",
];

/**
 * Second opinion on the model's "publish" verdict: gaming outlets also cover
 * films and TV. Needs a positive non-gaming word, because plenty of real game
 * coverage never says "game".
 */
export function isClearlyNotGaming(article: { title: string; content: string }): boolean {
  const text = `${article.title} ${article.content}`.toLowerCase();
  return (
    !GAMING_KEYWORDS.some((kw) => text.includes(kw)) && NON_GAMING_KEYWORDS.some((kw) => text.includes(kw))
  );
}

const NOT_NEWS = [
  // Guides
  /\bhow to\b/i, /\bwhere to (?:find|get|buy|farm)\b/i, /\b(?:guide|walkthrough|tier list|interactive map)\b/i,
  /\b(?:safe|promo|redeem|locker) codes?\b/i, /\bcodes? \(/i, /\b(?:hints|answers?) (?:for|and)\b/i,
  /\bbest (?:\w+ ){0,2}(?:builds?|gear|weapons?|teams?|loadouts?|settings|perks|armou?r|characters)\b/i,
  /\bwhat to equip\b/i, /\ball \w+(?: \w+)? locations\b/i,
  // Shopping. "sales" is left alone: "one million sales" is news.
  /\b\d+% off\b/i, /\bsave (?:up to )?[$£€\d]/i, /\b(?:on|winter|summer|spring|autumn|holiday) sale\b/i,
  /\bdeals\b/i, /\blowest price\b/i, /\bblack friday\b/i,
  // Lists
  /^\W*(?:the )?\d+ (?:\w+ )?(?:best|worst)\b/i, /\branked\W*$/i,
];

/** Guides, shopping posts and rankings, judged by the outlet's own headline. */
export function isNotNews(headline: string): boolean {
  return NOT_NEWS.some((pattern) => pattern.test(headline));
}

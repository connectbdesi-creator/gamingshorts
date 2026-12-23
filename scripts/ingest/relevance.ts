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

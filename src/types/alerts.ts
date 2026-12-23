/** One story in /alerts.json, which the Worker reads to see what is new. */
export interface AlertStory {
  id: string;
  slug: string;
  headline: string;
  game: string | null;
  gameLabel: string | null;
}

/** What a browser shows for a story alert. */
export interface StoryAlert {
  title: string;
  body: string;
  url: string;
}

/** Which story alerts this browser wants. */
export interface AlertSettings {
  /** The top story, once a day. */
  daily: boolean;
  /** Every story about a followed game. */
  games: boolean;
}

export const MAX_FOLLOWED_GAMES = 200;

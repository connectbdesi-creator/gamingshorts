export const DEFAULT_MAX_NEW_PER_SOURCE = 5;
export const FORCE_REFRESH_MAX_NEW_PER_SOURCE = 15;
/** News nobody approved within this time is stale, so it leaves the queue. */
export const PENDING_MAX_AGE_HOURS = 72;
/** Feeds only list recent items, so the oldest remembered links are safe to forget. */
export const MAX_SEEN = 30_000;

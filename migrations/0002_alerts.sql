-- Browsers that asked for story alerts (worker/alerts.ts). No account needed.
CREATE TABLE alert_subscriptions (
  endpoint TEXT PRIMARY KEY,
  daily INTEGER NOT NULL,       -- 1: the top story, once a day
  games TEXT NOT NULL,          -- JSON list of game slugs to be told about
  time_zone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  checked_at TEXT NOT NULL,     -- stories added up to here have been dealt with
  daily_on TEXT NOT NULL DEFAULT '', -- the reader's date of the last top story
  pending TEXT,                 -- the alert the browser is about to ask for
  opened INTEGER NOT NULL DEFAULT 1  -- 0: the last alert has not been opened yet
);
CREATE INDEX alert_subscriptions_due ON alert_subscriptions(checked_at);

-- When each story was first seen live, so each is announced once.
CREATE TABLE alert_stories (
  id TEXT PRIMARY KEY,
  seen_at TEXT NOT NULL         -- '' for stories that were there before alerts were
);

-- Totals only: nothing here says who opened what.
CREATE TABLE alert_days (
  day TEXT PRIMARY KEY,
  sent INTEGER NOT NULL DEFAULT 0,
  opened INTEGER NOT NULL DEFAULT 0
);

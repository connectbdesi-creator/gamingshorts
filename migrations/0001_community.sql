-- Accounts, comments, votes, followed games and tips (worker/community.ts).
-- Times are ISO 8601 text in UTC.

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  google_sub TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  bio TEXT NOT NULL DEFAULT '',
  platforms TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  trusted INTEGER NOT NULL DEFAULT 0, -- 1 after a first comment is approved: later ones go live at once
  banned INTEGER NOT NULL DEFAULT 0,
  staff INTEGER NOT NULL DEFAULT 0    -- 1 can moderate; set by hand, never through the API
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Titles of the story and game pages that people comment on or follow.
CREATE TABLE pages (
  path TEXT PRIMARY KEY,
  title TEXT NOT NULL
);

CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  story TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES comments(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  spoiler INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending', 'live', 'hidden', 'removed')),
  created_at TEXT NOT NULL
);
CREATE INDEX comments_story ON comments(story, status);
CREATE INDEX comments_user ON comments(user_id, created_at);
CREATE INDEX comments_status ON comments(status, id);
CREATE INDEX comments_parent ON comments(parent_id);

CREATE TABLE votes (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX votes_user ON votes(user_id);

CREATE TABLE reports (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX reports_user ON reports(user_id);

CREATE TABLE game_follows (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, game)
);

CREATE TABLE user_follows (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, followed_id)
);
CREATE INDEX user_follows_followed ON user_follows(followed_id);

-- News and leaks sent in by readers. Private until accepted; then the profile
-- links to the story that came out of it.
CREATE TABLE tips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('news', 'leak')),
  game TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  source_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  story TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);
CREATE INDEX tips_user ON tips(user_id, created_at);
CREATE INDEX tips_status ON tips(status, id);
CREATE INDEX tips_story ON tips(story);

-- The only place points are defined. Commenting many times on one story counts once.
CREATE VIEW point_events AS
  SELECT user_id, 2 AS points, 'comment' AS kind, MIN(created_at) AS created_at
    FROM comments WHERE status = 'live' GROUP BY user_id, story
  UNION ALL
  SELECT c.user_id, 1, 'upvote', v.created_at
    FROM votes v JOIN comments c ON c.id = v.comment_id WHERE v.value = 1 AND c.status = 'live'
  UNION ALL
  SELECT user_id, 10, 'tip', reviewed_at FROM tips WHERE status = 'accepted';

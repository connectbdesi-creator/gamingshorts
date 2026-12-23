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
  staff INTEGER NOT NULL DEFAULT 0    -- 1: team member, can moderate. 2: the AI moderator. Set by hand, never through the API
);

-- The AI moderator (docs/moderator.md). Google account numbers are digits, so nobody can sign in as it.
INSERT INTO users (google_sub, name, bio, created_at, trusted, staff) VALUES (
  'ai-moderator',
  'GamingShorts AI',
  'I''m an AI. I check first comments and tips, and I answer when nobody else has replied within a day. I can be wrong, so check the linked report.',
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 1, 2
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- The story and game pages ("/news/…", "/game/…") that people vote on, comment
-- on or follow. The triggers below keep the numbers up to date.
CREATE TABLE pages (
  path TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  comments INTEGER NOT NULL DEFAULT 0, -- player reviews included
  ratings INTEGER NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0     -- sum of all ratings
);

CREATE TABLE page_votes (
  page TEXT NOT NULL REFERENCES pages(path),
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at TEXT NOT NULL,
  PRIMARY KEY (page, user_id)
);
CREATE INDEX page_votes_user ON page_votes(user_id, created_at);

CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page TEXT NOT NULL REFERENCES pages(path),
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES comments(id) ON DELETE SET NULL,
  reply_to INTEGER REFERENCES users(id) ON DELETE SET NULL, -- the member being answered
  stars INTEGER CHECK (stars BETWEEN 1 AND 5), -- set on a player's review of a game; its text may be empty
  body TEXT NOT NULL,
  spoiler INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending', 'live', 'hidden', 'removed')),
  created_at TEXT NOT NULL
);
CREATE INDEX comments_page ON comments(page, status);
CREATE UNIQUE INDEX comments_one_review ON comments(page, user_id) WHERE stars IS NOT NULL AND status != 'removed';
CREATE INDEX comments_recent ON comments(created_at);
CREATE INDEX comments_user ON comments(user_id, created_at);
CREATE INDEX comments_status ON comments(status, id);
CREATE INDEX comments_parent ON comments(parent_id);

CREATE TRIGGER page_vote_added AFTER INSERT ON page_votes BEGIN
  UPDATE pages SET score = score + NEW.value WHERE path = NEW.page;
END;
CREATE TRIGGER page_vote_removed AFTER DELETE ON page_votes BEGIN
  UPDATE pages SET score = score - OLD.value WHERE path = OLD.page;
END;
CREATE TRIGGER comment_added AFTER INSERT ON comments WHEN NEW.status = 'live' BEGIN
  UPDATE pages SET comments = comments + (NEW.stars IS NULL), ratings = ratings + (NEW.stars IS NOT NULL), stars = stars + COALESCE(NEW.stars, 0)
    WHERE path = NEW.page;
END;
CREATE TRIGGER comment_changed AFTER UPDATE OF status, stars ON comments BEGIN
  UPDATE pages SET
    comments = comments + (NEW.status = 'live' AND NEW.stars IS NULL) - (OLD.status = 'live' AND OLD.stars IS NULL),
    ratings = ratings + (NEW.status = 'live' AND NEW.stars IS NOT NULL) - (OLD.status = 'live' AND OLD.stars IS NOT NULL),
    stars = stars + (NEW.status = 'live') * COALESCE(NEW.stars, 0) - (OLD.status = 'live') * COALESCE(OLD.stars, 0)
    WHERE path = NEW.page;
END;
CREATE TRIGGER comment_deleted AFTER DELETE ON comments WHEN OLD.status = 'live' BEGIN
  UPDATE pages SET comments = comments - (OLD.stars IS NULL), ratings = ratings - (OLD.stars IS NOT NULL), stars = stars - COALESCE(OLD.stars, 0)
    WHERE path = OLD.page;
END;

-- One for every reply to someone else, once the reply is live.
CREATE TABLE notifications (
  comment_id INTEGER PRIMARY KEY REFERENCES comments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  read_at TEXT,
  pushed_at TEXT
);
CREATE INDEX notifications_user ON notifications(user_id, created_at);
CREATE INDEX notifications_unpushed ON notifications(created_at) WHERE pushed_at IS NULL;

CREATE TRIGGER reply_added AFTER INSERT ON comments WHEN NEW.status = 'live' AND NEW.reply_to != NEW.user_id BEGIN
  INSERT OR IGNORE INTO notifications (comment_id, user_id, created_at) VALUES (NEW.id, NEW.reply_to, NEW.created_at);
END;
CREATE TRIGGER reply_approved AFTER UPDATE OF status ON comments
  WHEN NEW.status = 'live' AND OLD.status = 'pending' AND NEW.reply_to != NEW.user_id BEGIN
  INSERT OR IGNORE INTO notifications (comment_id, user_id, created_at)
    VALUES (NEW.id, NEW.reply_to, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
END;

-- Browsers that asked to be told about replies (worker/push.ts).
CREATE TABLE push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL
);
CREATE INDEX push_subscriptions_user ON push_subscriptions(user_id);

-- Holds the site's own push key, made on first use.
CREATE TABLE settings (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- What the AI moderator may answer: a day old, and no reply from anyone else.
CREATE VIEW unanswered_comments AS
  SELECT c.id, c.page, p.title, c.user_id, c.stars, c.body, c.spoiler, c.created_at
    FROM comments c JOIN users u ON u.id = c.user_id JOIN pages p ON p.path = c.page
    WHERE c.status = 'live' AND c.parent_id IS NULL AND c.body != '' AND u.staff = 0 AND u.banned = 0
      AND c.created_at BETWEEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-14 days') AND strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')
      AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent_id = c.id AND r.user_id != c.user_id AND r.status = 'live');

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

-- The only place points are defined. Commenting many times on one page counts once.
CREATE VIEW point_events AS
  SELECT user_id, 2 AS points, 'comment' AS kind, MIN(created_at) AS created_at
    FROM comments WHERE status = 'live' AND body != '' GROUP BY user_id, page
  UNION ALL
  SELECT c.user_id, 1, 'upvote', v.created_at
    FROM votes v JOIN comments c ON c.id = v.comment_id WHERE v.value = 1 AND c.status = 'live'
  UNION ALL
  SELECT user_id, 10, 'tip', reviewed_at FROM tips WHERE status = 'accepted';

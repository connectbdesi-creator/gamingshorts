// Community API: Google sign-in, profiles, comments, followed games, the
// leaderboard and tips. Tables: migrations/. Shapes: src/types/community.ts.
//
// Moderation: a member's first comment waits for approval, as does any comment
// with a link. After one approval their comments go live at once. Three reports
// hide a comment until it is reviewed.
import { PLATFORMS, type PlatformSlug } from "@/lib/platforms";
import { SITE_NAME } from "@/lib/site";
import {
  MAX_BIO,
  MAX_COMMENT,
  MAX_NAME,
  MAX_TIP,
  RATABLE_META,
  type Comment,
  type CommentPreview,
  type Contribution,
  type DiscussedPage,
  type FollowedGame,
  type LeaderboardRange,
  type LeaderboardRow,
  type Me,
  type ModerationQueue,
  type MyTip,
  type Notification,
  type PageStats,
  type PageVote,
  type Profile,
} from "@/types/community";
import { MAX_FOLLOWED_GAMES } from "@/types/alerts";
import { countOpened, saveAlerts, takeAlert } from "./alerts";
import type { Env } from "./env";
import { verifyGoogleToken } from "./google";
import { getPushKey, isPushEndpoint } from "./push";

const COOKIE = "__Host-session";
const SESSION_DAYS = 30;
const COMMENTS_PER_DAY = 20;
const TIPS_PER_DAY = 5;
const REPORTS_TO_HIDE = 3;
const MAX_FOLLOWED_USERS = 500;
const MAX_PAGE_STATS = 1000;
const MAX_PAGE_VOTES = 1000;
const GAME_PATH = /^\/game\/[a-z0-9-]{1,120}$/;
const AI_STAFF = 2; // users.staff
const DAY_MS = 24 * 60 * 60 * 1000;

const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|gg|ru|xyz|co|me|tv|info|shop|site|online|link|ly)\b/i;
const RESERVED_NAME = new RegExp(`^(?:${SITE_NAME}(?:team|staff|ai|bot)?|ai|bot|aimoderator|admin|administrator|moderator|mod|staff|editor|official|support)$`, "i");

interface UserRow {
  id: number;
  name: string;
  bio: string;
  platforms: string;
  created_at: string;
  trusted: number;
  banned: number;
  staff: number;
}

/** An expected failure, with a message for the reader. */
class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

const now = () => new Date().toISOString();
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const asMember = (u: { id: number; name: string; staff: number }) => ({ id: u.id, name: u.name, staff: u.staff > 0, ai: u.staff === AI_STAFF });

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** For answers that are the same for everyone: worker/index.ts keeps them for a few seconds. */
const SHARED = { "Cache-Control": "public, max-age=0, s-maxage=20" };

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}

/** Plain text: no control or invisible direction characters, at most one blank line in a row. */
function cleanText(value: unknown): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function requireText(value: unknown, what: string, min: number, max: number): string {
  const text = cleanText(value);
  if (text.length < min) throw new ApiError(400, `${what} is too short.`);
  if (text.length > max) throw new ApiError(400, `${what} is too long: ${max} characters at most.`);
  return text;
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"' };
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&(amp|lt|gt|quot);/g, (_, name) => named[name]);
}

/**
 * Title of a story or game page, or null if there is no such page. Read from
 * the page itself, so members can't attach text of their own to a made-up one.
 */
async function getPageTitle(env: Env, request: Request, path: string): Promise<string | null> {
  if (!/^\/(?:news|game)\/[a-z0-9-]{1,120}$/.test(path)) return null;
  const known = await env.DB.prepare("SELECT title FROM pages WHERE path = ?").bind(path).first<string>("title");
  if (known) return known;

  const page = await env.ASSETS.fetch(new URL(path, request.url).toString());
  if (page.status !== 200) return null;
  const title = (await page.text()).match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  if (!title) return null;
  const decoded = decodeEntities(title);
  await env.DB.prepare("INSERT OR IGNORE INTO pages (path, title) VALUES (?, ?)").bind(path, decoded).run();
  return decoded;
}

// ── Sessions ────────────────────────────────────────────────────────────────

function getToken(request: Request): string | null {
  const cookies = (request.headers.get("Cookie") ?? "").split(/;\s*/);
  const value = cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}

function sessionCookie(token: string, days: number): string {
  return `${COOKIE}=${token}; Path=/; Max-Age=${days * 24 * 60 * 60}; HttpOnly; Secure; SameSite=Lax`;
}

async function getUser(env: Env, request: Request): Promise<UserRow | null> {
  const token = getToken(request);
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.banned = 0`
  )
    .bind(await sha256(token), now())
    .first<UserRow>();
}

async function createUser(env: Env, googleSub: string): Promise<UserRow> {
  // Never the name from Google: members choose what the public sees.
  for (let attempt = 0; attempt < 5; attempt++) {
    const name = `Player ${crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000}`;
    await env.DB.prepare("INSERT OR IGNORE INTO users (google_sub, name, created_at) VALUES (?, ?, ?)")
      .bind(googleSub, name, now())
      .run();
    const user = await findByGoogle(env, googleSub);
    if (user) return user;
  }
  throw new Error("Could not create a user");
}

function findByGoogle(env: Env, googleSub: string): Promise<UserRow | null> {
  return env.DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(googleSub).first<UserRow>();
}

async function signIn(env: Env, body: Record<string, unknown>): Promise<Response> {
  const googleSub = await verifyGoogleToken(String(body.credential ?? ""), env.GOOGLE_CLIENT_ID);
  if (!googleSub) throw new ApiError(401, "Google sign-in could not be checked. Please try again.");

  const user = (await findByGoogle(env, googleSub)) ?? (await createUser(env, googleSub));
  if (user.banned) throw new ApiError(403, "This account has been closed for breaking the rules.");

  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now()),
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(
      await sha256(token),
      user.id,
      ago(-SESSION_DAYS * DAY_MS)
    ),
  ]);
  return json({ me: await describeMe(env, user) }, 200, { "Set-Cookie": sessionCookie(token, SESSION_DAYS) });
}

// ── Members ─────────────────────────────────────────────────────────────────

async function getFollowedGames(env: Env, userId: number): Promise<FollowedGame[]> {
  const { results } = await env.DB.prepare(
    `SELECT f.game AS slug, p.title AS label FROM game_follows f JOIN pages p ON p.path = '/game/' || f.game
     WHERE f.user_id = ? ORDER BY f.created_at`
  )
    .bind(userId)
    .all<FollowedGame>();
  return results;
}

async function describeMe(env: Env, user: UserRow): Promise<Me> {
  return {
    ...asMember(user),
    bio: user.bio,
    platforms: JSON.parse(user.platforms) as PlatformSlug[],
    games: await getFollowedGames(env, user.id),
    unread: (await env.DB.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL").bind(user.id).first<number>("n"))!,
  };
}

async function updateMe(env: Env, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  const name = cleanText(body.name).replace(/\s+/g, " ");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]+$/u.test(name) || name.length > MAX_NAME) {
    throw new ApiError(400, `Names need 2 to ${MAX_NAME} letters or numbers.`);
  }
  // Compared without spaces and dots, so "A d m i n" doesn't slip through.
  if (!user.staff && RESERVED_NAME.test(name.replace(/[^\p{L}\p{N}]/gu, ""))) {
    throw new ApiError(400, "That name is reserved.");
  }
  const bio = cleanText(body.bio).replace(/\s+/g, " ");
  if (bio.length > MAX_BIO) throw new ApiError(400, `Bios can be ${MAX_BIO} characters at most.`);
  if (LINK.test(bio) || LINK.test(name)) throw new ApiError(400, "Names and bios can't include links.");
  const chosen = Array.isArray(body.platforms) ? body.platforms : [];
  const platforms = PLATFORMS.map((p) => p.slug).filter((slug) => chosen.includes(slug));

  const taken = await env.DB.prepare("SELECT 1 FROM users WHERE name = ? AND id != ?").bind(name, user.id).first();
  if (taken) throw new ApiError(409, "That name is taken.");
  await env.DB.prepare("UPDATE users SET name = ?, bio = ?, platforms = ? WHERE id = ?")
    .bind(name, bio, JSON.stringify(platforms), user.id)
    .run();
  return json({ me: await describeMe(env, { ...user, name, bio, platforms: JSON.stringify(platforms) }) });
}

async function followGame(env: Env, request: Request, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  const slug = String(body.slug ?? "");
  if (body.on === false) {
    await env.DB.prepare("DELETE FROM game_follows WHERE user_id = ? AND game = ?").bind(user.id, slug).run();
  } else {
    if (!(await getPageTitle(env, request, `/game/${slug}`))) throw new ApiError(404, "We don't have a page for that game.");
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM game_follows WHERE user_id = ?").bind(user.id).first<number>("n");
    if (count! >= MAX_FOLLOWED_GAMES) throw new ApiError(400, `You can follow ${MAX_FOLLOWED_GAMES} games at most.`);
    await env.DB.prepare("INSERT OR IGNORE INTO game_follows (user_id, game, created_at) VALUES (?, ?, ?)")
      .bind(user.id, slug, now())
      .run();
  }
  return json({ games: await getFollowedGames(env, user.id) });
}

async function followUser(env: Env, user: UserRow, id: number, body: Record<string, unknown>): Promise<Response> {
  if (id === user.id) throw new ApiError(400, "You can't follow yourself.");
  if (body.on === false) {
    await env.DB.prepare("DELETE FROM user_follows WHERE user_id = ? AND followed_id = ?").bind(user.id, id).run();
  } else {
    const exists = await env.DB.prepare("SELECT 1 FROM users WHERE id = ? AND banned = 0").bind(id).first();
    if (!exists) throw new ApiError(404, "That member no longer exists.");
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM user_follows WHERE user_id = ?").bind(user.id).first<number>("n");
    if (count! >= MAX_FOLLOWED_USERS) throw new ApiError(400, `You can follow ${MAX_FOLLOWED_USERS} members at most.`);
    await env.DB.prepare("INSERT OR IGNORE INTO user_follows (user_id, followed_id, created_at) VALUES (?, ?, ?)")
      .bind(user.id, id, now())
      .run();
  }
  const followers = await env.DB.prepare("SELECT COUNT(*) AS n FROM user_follows WHERE followed_id = ?").bind(id).first<number>("n");
  return json({ followedByMe: body.on !== false, followers });
}

async function getProfile(env: Env, id: number, viewer: UserRow | null): Promise<Response> {
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND banned = 0").bind(id).first<UserRow>();
  if (!user) throw new ApiError(404, "That member no longer exists.");

  const stats = await env.DB.prepare(
    `SELECT
       (SELECT COALESCE(SUM(points), 0) FROM point_events WHERE user_id = ?1) AS points,
       (SELECT COUNT(*) FROM point_events WHERE user_id = ?1 AND kind = 'upvote') AS upvotes,
       (SELECT COUNT(*) FROM comments WHERE user_id = ?1 AND status = 'live') AS commentCount,
       (SELECT COUNT(*) FROM tips WHERE user_id = ?1 AND status = 'accepted') AS tipCount,
       (SELECT COUNT(*) FROM user_follows WHERE followed_id = ?1) AS followers,
       (SELECT COUNT(*) FROM user_follows WHERE user_id = ?1) AS following,
       EXISTS (SELECT 1 FROM user_follows WHERE followed_id = ?1 AND user_id = ?2) AS followedByMe`
  )
    .bind(id, viewer?.id ?? 0)
    .first<Pick<Profile, "points" | "upvotes" | "commentCount" | "tipCount" | "followers" | "following"> & { followedByMe: number }>();

  const ahead = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM (
       SELECT e.user_id FROM point_events e JOIN users u ON u.id = e.user_id
       WHERE u.banned = 0 AND u.staff = 0 GROUP BY e.user_id HAVING SUM(e.points) > ?)`
  )
    .bind(stats!.points)
    .first<number>("n");

  const contributions = await env.DB.prepare(
    `SELECT t.kind, t.story, p.title AS storyTitle, t.reviewed_at AS reviewedAt
     FROM tips t JOIN pages p ON p.path = '/news/' || t.story
     WHERE t.user_id = ? AND t.status = 'accepted' ORDER BY t.reviewed_at DESC LIMIT 20`
  )
    .bind(id)
    .all<Contribution>();

  const profile: Profile = {
    ...asMember(user),
    ...stats!,
    bio: user.bio,
    platforms: JSON.parse(user.platforms) as PlatformSlug[],
    games: await getFollowedGames(env, id),
    joinedAt: user.created_at,
    rank: stats!.points > 0 && !user.staff ? ahead! + 1 : null,
    isMe: viewer?.id === id,
    followedByMe: stats!.followedByMe === 1,
    contributions: contributions.results,
    recent: await getPreviews(env, "c.status = 'live' AND c.user_id = ?", [id], 10),
  };
  return json(profile);
}

async function getLeaderboard(env: Env, range: LeaderboardRange): Promise<Response> {
  const since = range === "all" ? "" : ago((range === "week" ? 7 : 30) * DAY_MS);
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.name, u.staff, SUM(e.points) AS points, SUM(e.kind = 'comment') AS comments, SUM(e.kind = 'tip') AS tips
     FROM point_events e JOIN users u ON u.id = e.user_id
     WHERE e.created_at > ? AND u.banned = 0 AND u.staff = 0
     GROUP BY u.id ORDER BY points DESC, u.id LIMIT 50`
  )
    .bind(since)
    .all<Omit<LeaderboardRow, "staff" | "ai"> & { staff: number }>();
  const rows: LeaderboardRow[] = results.map((r) => ({ ...r, staff: false, ai: false }));
  return json({ rows }, 200, SHARED);
}

// ── Comments ────────────────────────────────────────────────────────────────

interface PreviewRow {
  id: number;
  page: string;
  title: string;
  stars: number | null;
  body: string;
  spoiler: number;
  status: string;
  created_at: string;
  user_id: number;
  name: string;
  staff: number;
}

const PREVIEW_SELECT = `SELECT c.id, c.page, p.title, c.stars, c.body, c.spoiler, c.status, c.created_at, c.user_id, u.name, u.staff
  FROM comments c JOIN users u ON u.id = c.user_id JOIN pages p ON p.path = c.page`;

function toPreview(row: PreviewRow): CommentPreview {
  return {
    id: row.id,
    page: row.page,
    pageTitle: row.title,
    stars: row.stars,
    body: row.body,
    spoiler: row.spoiler === 1,
    createdAt: row.created_at,
    author: asMember({ ...row, id: row.user_id }),
  };
}

const shorten = (row: PreviewRow): CommentPreview => ({ ...toPreview(row), body: row.spoiler ? "" : row.body.slice(0, 240) });

async function getPreviews(env: Env, where: string, params: unknown[], limit: number): Promise<CommentPreview[]> {
  const { results } = await env.DB.prepare(`${PREVIEW_SELECT} WHERE ${where} AND u.banned = 0 ORDER BY c.id DESC LIMIT ?`)
    .bind(...params, limit)
    .all<PreviewRow>();
  return results.map(shorten);
}

async function listComments(env: Env, page: string, viewer: UserRow | null): Promise<Response> {
  const viewerId = viewer?.id ?? 0;
  const { results } = await env.DB.prepare(
    `SELECT c.*, u.name, u.staff,
       (SELECT COALESCE(SUM(value), 0) FROM votes WHERE comment_id = c.id) AS score,
       (SELECT value FROM votes WHERE comment_id = c.id AND user_id = ?2) AS my_vote
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.page = ?1 AND u.banned = 0 AND (c.status = 'live' OR (c.status = 'pending' AND c.user_id = ?2))
     ORDER BY c.id DESC LIMIT 300`
  )
    .bind(page, viewerId)
    .all<PreviewRow & { parent_id: number | null; score: number; my_vote: -1 | 1 | null }>();

  const points = await env.DB.prepare(
    `SELECT user_id, SUM(points) AS points FROM point_events
     WHERE user_id IN (SELECT user_id FROM comments WHERE page = ? AND status = 'live') GROUP BY user_id`
  )
    .bind(page)
    .all<{ user_id: number; points: number }>();
  const pointsByUser = new Map(points.results.map((r) => [r.user_id, r.points]));

  const tippedBy = await env.DB.prepare(
    `SELECT u.id, u.name, u.staff FROM tips t JOIN users u ON u.id = t.user_id
     WHERE '/news/' || t.story = ? AND t.status = 'accepted' AND u.banned = 0 ORDER BY t.id LIMIT 1`
  )
    .bind(page)
    .first<{ id: number; name: string; staff: number }>();

  const ids = new Set(results.map((r) => r.id));
  const comments: Comment[] = results.map((r) => ({
    id: r.id,
    parentId: r.parent_id !== null && ids.has(r.parent_id) ? r.parent_id : null,
    stars: r.stars,
    body: r.body,
    spoiler: r.spoiler === 1,
    createdAt: r.created_at,
    pending: r.status === "pending",
    score: r.score,
    myVote: r.my_vote ?? 0,
    mine: r.user_id === viewerId,
    author: { ...asMember({ ...r, id: r.user_id }), points: pointsByUser.get(r.user_id) ?? 0 },
  }));
  return json({ comments, tippedBy: tippedBy && asMember(tippedBy) });
}

/** The stars of a player's review: only for a game that is out, which its page says. */
async function requireStars(env: Env, request: Request, page: string, body: Record<string, unknown>): Promise<number> {
  const stars = Number(body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new ApiError(400, "Choose 1 to 5 stars.");
  if (!GAME_PATH.test(page) || body.parentId != null) throw new ApiError(400, "Only games can be rated.");
  const html = await (await env.ASSETS.fetch(new URL(page, request.url).toString())).text();
  if (!html.includes(`<meta name="${RATABLE_META}"`)) throw new ApiError(400, "Ratings aren't open for this game yet.");
  return stars;
}

async function postComment(env: Env, request: Request, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  const page = String(body.page ?? "");
  const stars = body.stars == null ? null : await requireStars(env, request, page, body);
  const text = requireText(body.body, stars ? "Your review" : "Your comment", stars ? 0 : 2, MAX_COMMENT);
  if (!(await getPageTitle(env, request, page))) throw new ApiError(404, "That page doesn't exist.");

  let parentId: number | null = null;
  let replyTo: number | null = null;
  if (body.parentId != null) {
    const parent = await env.DB.prepare("SELECT id, parent_id, user_id FROM comments WHERE id = ? AND page = ? AND status = 'live'")
      .bind(Number(body.parentId) || 0, page)
      .first<{ id: number; parent_id: number | null; user_id: number }>();
    if (!parent) throw new ApiError(404, "That comment has been removed.");
    parentId = parent.parent_id ?? parent.id; // One level of replies.
    replyTo = parent.user_id;
  }

  const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE user_id = ? AND created_at > ?")
    .bind(user.id, ago(DAY_MS))
    .first<number>("n");
  if (today! >= COMMENTS_PER_DAY) throw new ApiError(429, "You've reached today's comment limit. Come back tomorrow.");

  const live = user.staff > 0 || !text || (user.trusted === 1 && !LINK.test(text));
  if (stars) {
    const mine = await env.DB.prepare("SELECT id, status FROM comments WHERE page = ? AND user_id = ? AND stars IS NOT NULL AND status != 'removed'")
      .bind(page, user.id)
      .first<{ id: number; status: string }>();
    if (mine) {
      // Rewriting a review that readers reported must not bring it back.
      const status = mine.status === "hidden" ? "hidden" : live ? "live" : "pending";
      await env.DB.prepare("UPDATE comments SET stars = ?, body = ?, spoiler = ?, status = ? WHERE id = ?")
        .bind(stars, text, body.spoiler === true ? 1 : 0, status, mine.id)
        .run();
      return json({ pending: status !== "live" });
    }
  }
  await env.DB.prepare(
    "INSERT INTO comments (page, user_id, parent_id, reply_to, stars, body, spoiler, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(page, user.id, parentId, replyTo, stars, text, body.spoiler === true ? 1 : 0, live ? "live" : "pending", now())
    .run();
  return json({ pending: !live }, 201);
}

const toVote = (value: unknown) => (value === 1 || value === -1 ? value : 0);

async function actOnComment(
  env: Env,
  user: UserRow,
  id: number,
  action: string,
  body: Record<string, unknown>
): Promise<Response> {
  const comment = await env.DB.prepare("SELECT user_id, status FROM comments WHERE id = ? AND status IN ('live', 'pending')")
    .bind(id)
    .first<{ user_id: number; status: string }>();
  const mine = comment?.user_id === user.id;
  if (!comment || (comment.status === "pending" && !mine)) throw new ApiError(404, "That comment has been removed.");

  if (action === "delete") {
    if (!mine) throw new ApiError(403, "You can only delete your own comments.");
    await env.DB.prepare("UPDATE comments SET status = 'removed', body = '' WHERE id = ?").bind(id).run();
    return json({});
  }
  if (mine) throw new ApiError(400, "That's your own comment.");

  if (action === "report") {
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO reports (comment_id, user_id, created_at) VALUES (?, ?, ?)").bind(id, user.id, now()),
      env.DB.prepare(
        `UPDATE comments SET status = 'hidden'
         WHERE id = ?1 AND status = 'live' AND (SELECT COUNT(*) FROM reports WHERE comment_id = ?1) >= ?2`
      ).bind(id, REPORTS_TO_HIDE),
    ]);
    return json({});
  }

  const value = toVote(body.value);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM votes WHERE comment_id = ? AND user_id = ?").bind(id, user.id),
    ...(value
      ? [env.DB.prepare("INSERT INTO votes (comment_id, user_id, value, created_at) VALUES (?, ?, ?, ?)").bind(id, user.id, value, now())]
      : []),
  ]);
  const score = await env.DB.prepare("SELECT COALESCE(SUM(value), 0) AS n FROM votes WHERE comment_id = ?").bind(id).first<number>("n");
  return json({ score, myVote: value });
}

// ── Votes and counts for stories and games ─────────────────────────────────

/** Score and comment count of every page people have reacted to, newest pages first. */
async function getPageStats(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT path, score, comments, ratings, stars FROM pages WHERE score != 0 OR comments > 0 OR ratings > 0 ORDER BY rowid DESC LIMIT ?"
  )
    .bind(MAX_PAGE_STATS)
    .all<PageStats & { path: string }>();
  const stats = Object.fromEntries(results.map(({ path, ...counts }) => [path, counts]));
  return json({ stats }, 200, SHARED);
}

/** The pages with the most comments this week. The counts shown are for all time. */
async function getMostDiscussed(env: Env): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT p.path AS page, p.title, p.score, p.comments, p.ratings, p.stars FROM comments c JOIN pages p ON p.path = c.page
     WHERE c.created_at > ? AND c.status = 'live' AND c.stars IS NULL GROUP BY p.path ORDER BY COUNT(*) DESC, p.score DESC LIMIT 6`
  )
    .bind(ago(7 * DAY_MS))
    .all<DiscussedPage>();
  return json({ pages: results }, 200, SHARED);
}

async function getMyPageVotes(env: Env, user: UserRow): Promise<Response> {
  const { results } = await env.DB.prepare("SELECT page, value FROM page_votes WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .bind(user.id, MAX_PAGE_VOTES)
    .all<{ page: string; value: -1 | 1 }>();
  return json({ votes: Object.fromEntries(results.map((v) => [v.page, v.value])) });
}

async function votePage(env: Env, request: Request, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  const page = String(body.page ?? "");
  if (!(await getPageTitle(env, request, page))) throw new ApiError(404, "That page doesn't exist.");
  const value = toVote(body.value);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM page_votes WHERE page = ? AND user_id = ?").bind(page, user.id),
    ...(value
      ? [env.DB.prepare("INSERT INTO page_votes (page, user_id, value, created_at) VALUES (?, ?, ?, ?)").bind(page, user.id, value, now())]
      : []),
  ]);
  const stats = await env.DB.prepare("SELECT score, comments, ratings, stars FROM pages WHERE path = ?").bind(page).first<PageStats>();
  const vote: PageVote = { ...stats!, myVote: value };
  return json(vote);
}

// ── Notifications ───────────────────────────────────────────────────────────

async function getNotifications(env: Env, user: UserRow): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT q.*, n.read_at FROM notifications n JOIN (${PREVIEW_SELECT} WHERE c.status = 'live' AND u.banned = 0) q ON q.id = n.comment_id
     WHERE n.user_id = ? ORDER BY n.created_at DESC LIMIT 30`
  )
    .bind(user.id)
    .all<PreviewRow & { read_at: string | null }>();
  const notifications: Notification[] = results.map((row) => ({ ...shorten(row), read: row.read_at !== null }));
  return json({ notifications });
}

/** Story alerts work without an account: the endpoint is a secret that only this browser and we know. */
async function handleAlerts(env: Env, endpoint: string, body: Record<string, unknown>): Promise<Response> {
  const browser = String(body.endpoint ?? "");
  if (!isPushEndpoint(browser)) throw new ApiError(400, "This browser's notifications aren't supported.");
  if (endpoint === "POST /alerts/next") return json({ alert: await takeAlert(env.DB, browser) });
  if (endpoint === "POST /alerts/opened") await countOpened(env.DB, browser);
  else await saveAlerts(env.DB, browser, body);
  return json({});
}

async function savePushSubscription(env: Env, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  const endpoint = String(body.endpoint ?? "");
  if (body.on === false) {
    await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?").bind(endpoint, user.id).run();
    return json({});
  }
  if (!isPushEndpoint(endpoint)) throw new ApiError(400, "This browser's notifications aren't supported.");
  await env.DB.prepare("INSERT OR REPLACE INTO push_subscriptions (endpoint, user_id, created_at) VALUES (?, ?, ?)")
    .bind(endpoint, user.id, now())
    .run();
  return json({});
}

// ── Tips ────────────────────────────────────────────────────────────────────

interface TipRow {
  id: number;
  kind: MyTip["kind"];
  game: string;
  details: string;
  source_url: string;
  status: MyTip["status"];
  story: string | null;
  created_at: string;
}

const toTip = (t: TipRow) => ({ id: t.id, kind: t.kind, game: t.game, details: t.details, createdAt: t.created_at });

async function listMyTips(env: Env, user: UserRow): Promise<Response> {
  const { results } = await env.DB.prepare("SELECT * FROM tips WHERE user_id = ? ORDER BY id DESC LIMIT 50").bind(user.id).all<TipRow>();
  const tips: MyTip[] = results.map((t) => ({ ...toTip(t), status: t.status, story: t.story }));
  return json({ tips });
}

async function postTip(env: Env, user: UserRow, body: Record<string, unknown>): Promise<Response> {
  if (body.kind !== "news" && body.kind !== "leak") throw new ApiError(400, "Choose news or leak.");
  const details = requireText(body.details, "Your tip", 20, MAX_TIP);
  const game = cleanText(body.game).slice(0, 80);
  let source: URL;
  try {
    source = new URL(cleanText(body.sourceUrl));
  } catch {
    throw new ApiError(400, "Add a link to where you saw it.");
  }
  if (source.protocol !== "https:" && source.protocol !== "http:") throw new ApiError(400, "Add a link to where you saw it.");
  if (source.href.length > 500) throw new ApiError(400, "That link is too long.");

  const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM tips WHERE user_id = ? AND created_at > ?")
    .bind(user.id, ago(DAY_MS))
    .first<number>("n");
  if (today! >= TIPS_PER_DAY) throw new ApiError(429, "You've reached today's tip limit. Come back tomorrow.");
  await env.DB.prepare("INSERT INTO tips (user_id, kind, game, details, source_url, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(user.id, body.kind, game, details, source.href, now())
    .run();
  return json({}, 201);
}

// ── Moderation (staff only) ─────────────────────────────────────────────────

async function getQueue(env: Env): Promise<Response> {
  const comments = await env.DB.prepare(
    `SELECT q.*, (SELECT COUNT(*) FROM reports WHERE comment_id = q.id) AS reports
     FROM (${PREVIEW_SELECT} WHERE c.status IN ('pending', 'hidden') AND u.banned = 0 ORDER BY c.id LIMIT 100) q`
  ).all<PreviewRow & { status: "pending" | "hidden"; reports: number }>();
  const tips = await env.DB.prepare(
    `SELECT t.*, t.user_id, u.name, u.staff FROM tips t JOIN users u ON u.id = t.user_id
     WHERE t.status = 'pending' AND u.banned = 0 ORDER BY t.id LIMIT 100`
  ).all<TipRow & { user_id: number; name: string; staff: number }>();

  const queue: ModerationQueue = {
    comments: comments.results.map((c) => ({ ...toPreview(c), status: c.status, reports: c.reports })),
    tips: tips.results.map((t) => ({
      ...toTip(t),
      sourceUrl: t.source_url,
      author: asMember({ ...t, id: t.user_id }),
    })),
  };
  return json(queue);
}

async function moderateComment(env: Env, id: number, action: unknown): Promise<Response> {
  const author = await env.DB.prepare("SELECT u.id, u.staff FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?")
    .bind(id)
    .first<{ id: number; staff: number }>();
  if (!author) throw new ApiError(404, "That comment no longer exists.");

  if (action === "approve") {
    await env.DB.batch([
      env.DB.prepare("UPDATE comments SET status = 'live' WHERE id = ? AND status IN ('pending', 'hidden')").bind(id),
      env.DB.prepare("UPDATE users SET trusted = 1 WHERE id = ?").bind(author.id),
      // One new report must not hide a comment that was just approved.
      env.DB.prepare("DELETE FROM reports WHERE comment_id = ?").bind(id),
    ]);
  } else if (action === "remove") {
    await env.DB.prepare("UPDATE comments SET status = 'removed' WHERE id = ?").bind(id).run();
  } else if (action === "ban") {
    if (author.staff) throw new ApiError(400, "Staff accounts can't be banned here.");
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET banned = 1 WHERE id = ?").bind(author.id),
      env.DB.prepare("UPDATE comments SET status = 'removed' WHERE user_id = ?").bind(author.id),
      env.DB.prepare("DELETE FROM votes WHERE user_id = ?").bind(author.id),
      env.DB.prepare("DELETE FROM page_votes WHERE user_id = ?").bind(author.id),
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(author.id),
    ]);
  } else {
    throw new ApiError(400, "Unknown action.");
  }
  return json({});
}

/** Accepting needs the published story, which then credits the member. */
async function moderateTip(env: Env, request: Request, id: number, body: Record<string, unknown>): Promise<Response> {
  let story: string | null = null;
  if (body.action === "accept") {
    story = String(body.story ?? "").trim().replace(/^.*\/news\//, "");
    if (!(await getPageTitle(env, request, `/news/${story}`))) throw new ApiError(400, "Add the address of the published story.");
  } else if (body.action !== "decline") {
    throw new ApiError(400, "Unknown action.");
  }
  await env.DB.prepare("UPDATE tips SET status = ?, story = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'")
    .bind(story ? "accepted" : "declined", story, now(), id)
    .run();
  return json({});
}

// ── Routes ──────────────────────────────────────────────────────────────────

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, "");
  const { method } = request;

  let body: Record<string, unknown> = {};
  if (method !== "GET") {
    // Another site can't send this header pair without the browser asking first.
    const fromHere = request.headers.get("Origin") === url.origin;
    const isJson = request.headers.get("Content-Type")?.startsWith("application/json");
    if (!fromHere || !isJson) throw new ApiError(403, "This request didn't come from the site.");
    const parsed: unknown = await request.json().catch(() => null);
    if (typeof parsed !== "object" || parsed === null) throw new ApiError(400, "Bad request.");
    body = parsed as Record<string, unknown>;
  }

  const endpoint = `${method} ${path.replace(/\/\d+(?=\/|$)/, "/:id")}`;
  const id = Number(path.match(/\/(\d+)(?=\/|$)/)?.[1] ?? 0);

  if (endpoint === "POST /sign-in") return signIn(env, body);
  if (endpoint === "GET /leaderboard") {
    const range = url.searchParams.get("range");
    return getLeaderboard(env, range === "week" || range === "all" ? range : "month");
  }

  if (endpoint === "GET /stats") return getPageStats(env);
  if (endpoint === "GET /discussed") return getMostDiscussed(env);

  if (endpoint === "GET /push") return json({ key: (await getPushKey(env.DB)).publicKey });
  if (["POST /alerts", "POST /alerts/next", "POST /alerts/opened"].includes(endpoint)) return handleAlerts(env, endpoint, body);

  const user = await getUser(env, request);
  switch (endpoint) {
    case "GET /me":
      return json({ me: user && (await describeMe(env, user)), googleClientId: env.GOOGLE_CLIENT_ID });
    case "GET /comments":
      return listComments(env, url.searchParams.get("page") ?? "", user);
    case "GET /activity":
      return json({ comments: await getPreviews(env, "c.status = 'live'", [], 20) });
    case "GET /members/:id":
      return getProfile(env, id, user);
  }

  if (!user) throw new ApiError(401, "Please sign in first.");
  switch (endpoint) {
    case "POST /sign-out":
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(getToken(request)!)).run();
      return json({}, 200, { "Set-Cookie": sessionCookie("", 0) });
    case "POST /me":
      return updateMe(env, user, body);
    case "POST /me/delete":
      // Everything they wrote goes too (ON DELETE CASCADE).
      await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(user.id).run();
      return json({}, 200, { "Set-Cookie": sessionCookie("", 0) });
    case "GET /notifications":
      return getNotifications(env, user);
    case "POST /notifications/read":
      await env.DB.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").bind(now(), user.id).run();
      return json({});
    case "POST /push":
      return savePushSubscription(env, user, body);
    case "GET /me/votes":
      return getMyPageVotes(env, user);
    case "POST /vote":
      return votePage(env, request, user, body);
    case "POST /me/games":
      return followGame(env, request, user, body);
    case "GET /activity/following":
      return json({
        comments: await getPreviews(
          env,
          "c.status = 'live' AND c.user_id IN (SELECT followed_id FROM user_follows WHERE user_id = ?)",
          [user.id],
          20
        ),
      });
    case "POST /members/:id/follow":
      return followUser(env, user, id, body);
    case "POST /comments":
      return postComment(env, request, user, body);
    case "POST /comments/:id/vote":
    case "POST /comments/:id/report":
    case "POST /comments/:id/delete":
      return actOnComment(env, user, id, endpoint.split("/").pop()!, body);
    case "GET /tips":
      return listMyTips(env, user);
    case "POST /tips":
      return postTip(env, user, body);
  }

  if (path.startsWith("/moderation") && user.staff) {
    if (endpoint === "GET /moderation") return getQueue(env);
    if (endpoint === "POST /moderation/comments/:id") return moderateComment(env, id, body.action);
    if (endpoint === "POST /moderation/tips/:id") return moderateTip(env, request, id, body);
  }
  throw new ApiError(404, "Not found.");
}

export async function handleCommunity(request: Request, env: Env): Promise<Response> {
  try {
    return await route(request, env);
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status);
    console.error(error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

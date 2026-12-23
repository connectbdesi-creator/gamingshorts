// Story alerts: the day's top story, and stories about followed games. Every
// few minutes the Worker compares /alerts.json with the stories it has seen,
// and tells the browsers that want to know. The push itself is empty, as for
// replies (worker/push.ts): the service worker then asks for its alert.
import { MAX_FOLLOWED_GAMES, type AlertStory, type StoryAlert } from "@/types/alerts";
import type { Env } from "./env";
import { sendPushes } from "./push";

const LOOK_AT = 500;
/** Nobody is woken up: alerts wait for the reader's morning. */
const FIRST_HOUR = 8;
const LAST_HOUR = 21;
/** Older than this by then, and it's no longer news. */
const FRESH_MS = 12 * 60 * 60 * 1000;

interface Subscription {
  endpoint: string;
  daily: number;
  games: string;
  time_zone: string;
  checked_at: string;
  daily_on: string;
}

type SeenStory = AlertStory & { seenAt: string };

/** The date and hour in a time zone, or null if there is no such zone. */
function localTime(timeZone: string, at: Date): { date: string; hour: number } | null {
  try {
    const format = new Intl.DateTimeFormat("en-CA", {
      timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    });
    const part = Object.fromEntries(format.formatToParts(at).map((p) => [p.type, p.value]));
    return { date: `${part.year}-${part.month}-${part.day}`, hour: Number(part.hour) };
  } catch {
    return null;
  }
}

/** Saves what a browser wants to hear about. The caller has checked the endpoint. */
export async function saveAlerts(db: D1Database, endpoint: string, body: Record<string, unknown>): Promise<void> {
  const chosen: unknown[] = Array.isArray(body.games) ? body.games : [];
  const games = chosen.filter((g): g is string => typeof g === "string" && /^[a-z0-9-]{1,120}$/.test(g)).slice(0, MAX_FOLLOWED_GAMES);
  const daily = body.daily === true;
  if (body.on === false) {
    await db.prepare("DELETE FROM alert_subscriptions WHERE endpoint = ?").bind(endpoint).run();
    return;
  }
  const timeZone = String(body.timeZone ?? "");
  const now = new Date();
  await db
    .prepare(
      `INSERT INTO alert_subscriptions (endpoint, daily, games, time_zone, created_at, checked_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT (endpoint) DO UPDATE SET daily = ?2, games = ?3, time_zone = ?4`
    )
    .bind(endpoint, daily ? 1 : 0, JSON.stringify(games), localTime(timeZone, now) ? timeZone : "UTC", now.toISOString())
    .run();
}

/** The alert waiting for this browser. Handed out once. */
export async function takeAlert(db: D1Database, endpoint: string): Promise<StoryAlert | null> {
  const pending = await db.prepare("SELECT pending FROM alert_subscriptions WHERE endpoint = ?").bind(endpoint).first<string>("pending");
  if (!pending) return null;
  await db.prepare("UPDATE alert_subscriptions SET pending = NULL WHERE endpoint = ?").bind(endpoint).run();
  return JSON.parse(pending) as StoryAlert;
}

/** Counts an alert as opened, once per alert. */
export async function countOpened(db: D1Database, endpoint: string): Promise<void> {
  await db.batch([
    db
      .prepare(
        `INSERT INTO alert_days (day, opened) SELECT ?, 1 FROM alert_subscriptions WHERE endpoint = ? AND opened = 0
         ON CONFLICT (day) DO UPDATE SET opened = opened + 1`
      )
      .bind(new Date().toISOString().slice(0, 10), endpoint),
    db.prepare("UPDATE alert_subscriptions SET opened = 1 WHERE endpoint = ?").bind(endpoint),
  ]);
}

/** The live stories, most important first, each with when it was first seen. Notes the new ones. */
async function readStories(env: Env, now: Date): Promise<SeenStory[]> {
  const response = await env.ASSETS.fetch("https://assets.local/alerts.json");
  if (!response.ok) return [];
  const stories = (await response.json()) as AlertStory[];

  const read = async () => {
    const { results } = await env.DB.prepare("SELECT id, seen_at FROM alert_stories").all<{ id: string; seen_at: string }>();
    return new Map(results.map((r) => [r.id, r.seen_at]));
  };
  let seen = await read();
  const added = stories.filter((s) => !seen.has(s.id)).map((s) => s.id);
  if (added.length > 0) {
    // On the first run everything looks new, and none of it is.
    await env.DB.prepare("INSERT OR IGNORE INTO alert_stories (id, seen_at) SELECT value, ? FROM json_each(?)")
      .bind(seen.size === 0 ? "" : now.toISOString(), JSON.stringify(added))
      .run();
    seen = await read();
  }
  return stories.map((s) => ({ ...s, seenAt: seen.get(s.id) ?? "" }));
}

function chooseAlert(subscription: Subscription, stories: SeenStory[], today: string, now: Date): (StoryAlert & { daily: boolean }) | null {
  const oldest = new Date(now.getTime() - FRESH_MS).toISOString();
  const news = stories.filter((s) => s.seenAt > subscription.checked_at && s.seenAt > oldest);
  const games = new Set(JSON.parse(subscription.games) as string[]);
  const mine = news.filter((s) => s.game && games.has(s.game));
  const daily = subscription.daily === 1 && subscription.daily_on < today && news.length > 0;

  if (mine.length > 0) {
    const others = mine.length - 1;
    const more = others > 0 ? ` ${others} more ${others === 1 ? "story" : "stories"} about your games.` : "";
    return { title: mine[0].headline, body: `You follow ${mine[0].gameLabel ?? "this game"}.${more}`, url: `/news/${mine[0].slug}`, daily };
  }
  if (!daily) return null;
  const others = news.length - 1;
  const more = others > 0 ? ` ${others} more new ${others === 1 ? "story" : "stories"} on the site.` : "";
  return { title: news[0].headline, body: `Today's top story.${more}`, url: `/news/${news[0].slug}`, daily };
}

/** Sends at most `limit` alerts. Browsers left over get theirs on the next run. */
export async function sendStoryAlerts(env: Env, limit: number, send: typeof fetch = fetch, now = new Date()): Promise<void> {
  const stories = await readStories(env, now);
  const newest = stories.reduce((max, s) => (s.seenAt > max ? s.seenAt : max), "");
  if (!newest || limit <= 0) return;

  const zones = await env.DB.prepare("SELECT DISTINCT time_zone FROM alert_subscriptions WHERE checked_at < ?")
    .bind(newest)
    .all<{ time_zone: string }>();
  const awake = new Map<string, string>();
  for (const { time_zone } of zones.results) {
    const local = localTime(time_zone, now);
    if (local && local.hour >= FIRST_HOUR && local.hour <= LAST_HOUR) awake.set(time_zone, local.date);
  }
  if (awake.size === 0) return;

  const { results } = await env.DB.prepare(
    `SELECT endpoint, daily, games, time_zone, checked_at, daily_on FROM alert_subscriptions
     WHERE checked_at < ? AND time_zone IN (SELECT value FROM json_each(?)) ORDER BY checked_at LIMIT ?`
  )
    .bind(newest, JSON.stringify([...awake.keys()]), LOOK_AT)
    .all<Subscription>();

  const done: string[] = [];
  const alerts: { endpoint: string; pending: string; daily_on: string }[] = [];
  for (const subscription of results) {
    if (alerts.length === limit) break;
    done.push(subscription.endpoint);
    const today = awake.get(subscription.time_zone)!;
    const alert = chooseAlert(subscription, stories, today, now);
    if (!alert) continue;
    const { daily, ...pending } = alert;
    alerts.push({ endpoint: subscription.endpoint, pending: JSON.stringify(pending), daily_on: daily ? today : subscription.daily_on });
  }

  // Saved before sending: the browser asks for its alert as soon as it hears from us.
  await env.DB.batch([
    env.DB.prepare("UPDATE alert_subscriptions SET checked_at = ? WHERE endpoint IN (SELECT value FROM json_each(?))").bind(newest, JSON.stringify(done)),
    env.DB.prepare(
      `UPDATE alert_subscriptions SET pending = j.value ->> 'pending', daily_on = j.value ->> 'daily_on', opened = 0
       FROM json_each(?) AS j WHERE alert_subscriptions.endpoint = j.value ->> 'endpoint'`
    ).bind(JSON.stringify(alerts)),
  ]);
  if (alerts.length === 0) return;

  const delivered = await sendPushes(env.DB, alerts.map((a) => a.endpoint), "stories", send);
  await env.DB.prepare("INSERT INTO alert_days (day, sent) VALUES (?1, ?2) ON CONFLICT (day) DO UPDATE SET sent = sent + ?2")
    .bind(now.toISOString().slice(0, 10), delivered)
    .run();
}

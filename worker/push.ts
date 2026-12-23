// Browser notifications: new replies here, stories in worker/alerts.ts. A push carries no text: the service
// worker (public/sw.js) wakes up and asks the site what is new. So nothing has
// to be encrypted, and the browser makers' push servers see no content.
import { CONTACT_EMAIL } from "@/lib/legal";

/** The browser makers' push servers. Anything else could make us call arbitrary addresses. */
const PUSH_HOSTS = /^(?:fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.(?:push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;
const CONTACT = `mailto:${CONTACT_EMAIL}`; // Push servers ask for one.
const KEY_ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
const TOKEN_HOURS = 12;
const TTL_HOURS = 24;
/** Free Workers may make 50 requests per run. */
export const PUSHES_PER_RUN = 40;

export function isPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && endpoint.length <= 1000 && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

function toBase64Url(data: ArrayBuffer | string): string {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The site's own key pair, made on first use, so nobody ever handles it. */
export async function getPushKey(db: D1Database): Promise<{ publicKey: string; privateKey: JsonWebKey }> {
  const read = () => db.prepare("SELECT value FROM settings WHERE name = 'push-key'").first<string>("value");
  let saved = await read();
  if (!saved) {
    const pair = (await crypto.subtle.generateKey(KEY_ALGORITHM, true, ["sign", "verify"])) as CryptoKeyPair;
    const value = JSON.stringify({
      publicKey: toBase64Url((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer),
      privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
    });
    await db.prepare("INSERT OR IGNORE INTO settings (name, value) VALUES ('push-key', ?)").bind(value).run();
    saved = await read();
  }
  return JSON.parse(saved!);
}

/** The signed header that push servers ask for (VAPID, RFC 8292). */
export async function createAuthorization(endpoint: string, key: Awaited<ReturnType<typeof getPushKey>>): Promise<string> {
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + TOKEN_HOURS * 60 * 60, sub: CONTACT };
  const unsigned = `${toBase64Url(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${toBase64Url(JSON.stringify(claims))}`;
  const privateKey = await crypto.subtle.importKey("jwk", key.privateKey, KEY_ALGORITHM, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(unsigned));
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${key.publicKey}`;
}

/**
 * Wakes up the browsers at these endpoints, and forgets the ones that are gone. Returns how many got it.
 * A push that waits for a browser to come online is replaced by the next one with the same topic.
 */
export async function sendPushes(db: D1Database, endpoints: string[], topic: "replies" | "stories", send: typeof fetch): Promise<number> {
  if (endpoints.length === 0) return 0;
  const key = await getPushKey(db);
  // One signature for each push server: signing is the slow part.
  const authorizations = new Map<string, string>();
  for (const endpoint of endpoints) {
    const { origin } = new URL(endpoint);
    if (!authorizations.has(origin)) authorizations.set(origin, await createAuthorization(endpoint, key));
  }

  const gone: string[] = [];
  let delivered = 0;
  await Promise.all(
    endpoints.map(async (endpoint) => {
      const headers = {
        Authorization: authorizations.get(new URL(endpoint).origin)!,
        TTL: String(TTL_HOURS * 60 * 60),
        Topic: topic,
        // Otherwise a phone that is asleep gets it whenever it next wakes up.
        Urgency: "high",
      };
      const res = await send(endpoint, { method: "POST", headers }).catch(() => null);
      if (res?.ok) delivered++;
      else if (res?.status === 404 || res?.status === 410) gone.push(endpoint);
      else console.error("Push refused", new URL(endpoint).host, res?.status);
    })
  );
  if (gone.length > 0) {
    // The browser is gone, or its owner turned notifications off.
    await db.batch(
      ["push_subscriptions", "alert_subscriptions"].map((table) =>
        db.prepare(`DELETE FROM ${table} WHERE endpoint IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(gone))
      )
    );
  }
  return delivered;
}

/** Returns how many pushes were sent, out of the PUSHES_PER_RUN there is room for. */
export async function pushNewReplies(db: D1Database, send: typeof fetch = fetch): Promise<number> {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT s.endpoint, s.user_id FROM notifications n JOIN push_subscriptions s ON s.user_id = n.user_id
       WHERE n.pushed_at IS NULL AND n.read_at IS NULL LIMIT ?`
    )
    .bind(PUSHES_PER_RUN)
    .all<{ endpoint: string; user_id: number }>();
  if (results.length === 0) return 0;

  await sendPushes(db, results.map((r) => r.endpoint), "replies", send);
  await db
    .prepare("UPDATE notifications SET pushed_at = ? WHERE pushed_at IS NULL AND user_id IN (SELECT value FROM json_each(?))")
    .bind(new Date().toISOString(), JSON.stringify(results.map((r) => r.user_id)))
    .run();
  return results.length;
}

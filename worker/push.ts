// Browser notifications for new replies. A push carries no text: the service
// worker (public/sw.js) wakes up and asks the site what is new. So nothing has
// to be encrypted, and the browser makers' push servers see no content.
import { CONTACT_EMAIL } from "@/lib/legal";

/** The browser makers' push servers. Anything else could make us call arbitrary addresses. */
const PUSH_HOSTS = /^(?:fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.(?:push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;
const CONTACT = `mailto:${CONTACT_EMAIL}`; // Push servers ask for one.
const KEY_ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
const TOKEN_HOURS = 12;
const BATCH = 40; // Free Workers may make 50 requests per run.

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

export async function pushNewReplies(db: D1Database, send: typeof fetch = fetch): Promise<void> {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT s.endpoint, s.user_id FROM notifications n JOIN push_subscriptions s ON s.user_id = n.user_id
       WHERE n.pushed_at IS NULL AND n.read_at IS NULL LIMIT ?`
    )
    .bind(BATCH)
    .all<{ endpoint: string; user_id: number }>();

  if (results.length > 0) {
    const key = await getPushKey(db);
    await Promise.all(
      results.map(async ({ endpoint }) => {
        const headers = { Authorization: await createAuthorization(endpoint, key), TTL: String(24 * 60 * 60) };
        const res = await send(endpoint, { method: "POST", headers }).catch(() => null);
        // The browser is gone, or its owner turned notifications off.
        if (res?.status === 404 || res?.status === 410) {
          await db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(endpoint).run();
        }
      })
    );
  }

  const users = [...new Set(results.map((r) => r.user_id))];
  const now = new Date().toISOString();
  for (const user of users) {
    await db.prepare("UPDATE notifications SET pushed_at = ? WHERE user_id = ? AND pushed_at IS NULL").bind(now, user).run();
  }
}

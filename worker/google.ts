// Checks a Google sign-in token against Google's public keys. No client secret is involved.

interface GoogleKey extends JsonWebKey {
  kid: string;
}

const KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ISSUERS = ["accounts.google.com", "https://accounts.google.com"];
const KEYS_TTL_MS = 60 * 60 * 1000;

let cachedKeys: GoogleKey[] = [];
let cachedAt = 0;

export async function fetchGoogleKeys(refresh: boolean): Promise<GoogleKey[]> {
  if (!refresh && Date.now() - cachedAt < KEYS_TTL_MS) return cachedKeys;
  const res = await fetch(KEYS_URL);
  if (!res.ok) throw new Error(`Google keys: ${res.status}`);
  cachedKeys = ((await res.json()) as { keys: GoogleKey[] }).keys;
  cachedAt = Date.now();
  return cachedKeys;
}

function decode(part: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

function decodeJson(part: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(decode(part)));
}

/** The Google account id, or null if the token is not a valid sign-in to this site. */
export async function verifyGoogleToken(
  token: string,
  clientId: string,
  getKeys: typeof fetchGoogleKeys = fetchGoogleKeys
): Promise<string | null> {
  const parts = token.split(".");
  if (!clientId || parts.length !== 3) return null;

  let header: Record<string, unknown>;
  let claims: Record<string, unknown>;
  let signature: Uint8Array<ArrayBuffer>;
  try {
    header = decodeJson(parts[0]);
    claims = decodeJson(parts[1]);
    signature = decode(parts[2]);
  } catch {
    return null;
  }
  if (header.alg !== "RS256") return null;

  const findKey = (keys: GoogleKey[]) => keys.find((k) => k.kid === header.kid);
  // Google rotates its keys, so an unknown one is worth a second look.
  const jwk = findKey(await getKeys(false)) ?? findKey(await getKeys(true));
  if (!jwk) return null;

  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, algorithm, false, ["verify"]);
  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  if (!(await crypto.subtle.verify(algorithm, key, signature, signed))) return null;

  const { iss, aud, exp, sub } = claims;
  if (!ISSUERS.includes(iss as string) || aud !== clientId) return null;
  if (typeof exp !== "number" || exp * 1000 < Date.now()) return null;
  return typeof sub === "string" && sub ? sub : null;
}

import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { beforeEach, test } from "node:test";
import type { Comment, LeaderboardRow, Me, ModerationQueue, Profile } from "@/types/community";
import { handleCommunity } from "./community";
import type { Env } from "./env";
import { verifyGoogleToken } from "./google";

const ORIGIN = "https://site.test";
const PAGES: Record<string, string> = {
  "/news/big-story": "Big &amp; bold &#x27;story&#x27;",
  "/news/other-story": "Other story",
  "/game/hades-2": "Hades II",
};

let db: DatabaseSync;
let env: Env;

/** The parts of D1 the API uses, on Node's own SQLite. */
function createD1(sqlite: DatabaseSync): D1Database {
  const prepare = (sql: string, params: SQLInputValue[] = []) => ({
    bind: (...values: SQLInputValue[]) => prepare(sql, values),
    run: async () => sqlite.prepare(sql).run(...params),
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    first: async (column?: string) => {
      const row = sqlite.prepare(sql).get(...params);
      return row ? (column ? row[column] : row) : null;
    },
  });
  const batch = async (statements: { run: () => Promise<unknown> }[]) => {
    for (const statement of statements) await statement.run();
  };
  return { prepare, batch } as unknown as D1Database;
}

async function addMember(name: string, extra: { trusted?: 1; staff?: 1 } = {}) {
  const token = Buffer.from(name.padEnd(32, "x")).toString("hex").slice(0, 64);
  const hash = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))).toString("hex");
  const { lastInsertRowid } = db
    .prepare("INSERT INTO users (google_sub, name, created_at, trusted, staff) VALUES (?, ?, '2026-01-01', ?, ?)")
    .run(name, name, extra.trusted ?? 0, extra.staff ?? 0);
  db.prepare("INSERT INTO sessions VALUES (?, ?, '2999-01-01')").run(hash, lastInsertRowid);
  return { id: Number(lastInsertRowid), cookie: `__Host-session=${token}` };
}

type Member = Awaited<ReturnType<typeof addMember>>;

async function call<T = Record<string, unknown>>(path: string, as?: Member | null, body?: object, headers = {}) {
  const res = await handleCommunity(
    new Request(`${ORIGIN}/api${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        ...(as ? { Cookie: as.cookie } : {}),
        ...(body ? { Origin: ORIGIN, "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body && JSON.stringify(body),
    }),
    env
  );
  return { status: res.status, data: (await res.json()) as T };
}

const comments = async (as?: Member) =>
  (await call<{ comments: Comment[] }>("/comments?story=big-story", as)).data.comments;
const post = (as: Member, body: string, more = {}) => call("/comments", as, { story: "big-story", body, ...more });

beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync("migrations/0001_community.sql", "utf8"));
  env = {
    DB: createD1(db),
    GOOGLE_CLIENT_ID: "client",
    ASSETS: {
      fetch: async (input: RequestInfo | URL) => {
        const title = PAGES[new URL(String(input)).pathname];
        return new Response(title && `<meta property="og:title" content="${title}"/>`, { status: title ? 200 : 404 });
      },
    } as Env["ASSETS"],
  };
});

test("a first comment waits for approval, later ones go live", async () => {
  const ann = await addMember("Ann");
  const staff = await addMember("Boss", { staff: 1 });

  assert.deepEqual((await post(ann, "First!")).data, { pending: true });
  assert.equal((await comments()).length, 0);
  assert.equal((await comments(ann))[0].pending, true);

  const queue = (await call<ModerationQueue>("/moderation", staff)).data;
  assert.equal(queue.comments[0].storyTitle, "Big & bold 'story'");
  await call(`/moderation/comments/${queue.comments[0].id}`, staff, { action: "approve" });
  assert.equal((await comments()).length, 1);

  assert.deepEqual((await post(ann, "Second")).data, { pending: false });
  assert.deepEqual((await post(ann, "Look at example.com/free")).data, { pending: true });
});

test("writes need a session, our own origin and a real story", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  assert.equal((await call("/comments", null, { story: "big-story", body: "hello" })).status, 401);
  assert.equal((await call("/comments", ann, { story: "big-story", body: "hello" }, { Origin: "https://evil.test" })).status, 403);
  assert.equal((await call("/comments", ann, { story: "made-up", body: "hello" })).status, 404);
  assert.equal((await call("/comments", ann, { story: "big-story", body: " " })).status, 400);
  assert.equal((await call("/comments", ann, { story: "big-story", body: "x".repeat(1001) })).status, 400);
});

test("moderation is for staff only", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  await post(ann, "hello");
  assert.equal((await call("/moderation", ann)).status, 404);
  assert.equal((await call("/moderation/comments/1", ann, { action: "remove" })).status, 404);
  assert.equal((await comments()).length, 1);
});

test("replies stay one level deep and survive their parent", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  const bob = await addMember("Bob", { trusted: 1 });
  await post(ann, "parent");
  await post(bob, "reply", { parentId: 1 });
  await post(ann, "reply to reply", { parentId: 2 });
  assert.deepEqual((await comments()).map((c) => c.parentId), [1, 1, null]);

  assert.equal((await call("/comments/1/delete", bob, {})).status, 403);
  await call("/comments/1/delete", ann, {});
  assert.deepEqual((await comments()).map((c) => c.parentId), [null, null]);
});

test("votes count once, can be changed, and not for yourself", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  const bob = await addMember("Bob");
  await post(ann, "vote for me");
  assert.equal((await call("/comments/1/vote", ann, { value: 1 })).status, 400);
  assert.equal((await call("/comments/1/vote", bob, { value: 1 })).data.score, 1);
  assert.equal((await call("/comments/1/vote", bob, { value: 1 })).data.score, 1);
  assert.equal((await call("/comments/1/vote", bob, { value: -1 })).data.score, -1);
  assert.equal((await call("/comments/1/vote", bob, { value: 99 })).data.score, 0);
});

test("three different reporters hide a comment", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  await post(ann, "rude");
  const reporters = [await addMember("R1"), await addMember("R2"), await addMember("R3")];
  await call("/comments/1/report", reporters[0], {});
  await call("/comments/1/report", reporters[0], {});
  await call("/comments/1/report", reporters[1], {});
  assert.equal((await comments()).length, 1);
  await call("/comments/1/report", reporters[2], {});
  assert.equal((await comments()).length, 0);
});

test("points: one story counts once, plus upvotes and accepted tips", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  const bob = await addMember("Bob", { trusted: 1 });
  const staff = await addMember("Boss", { staff: 1 });
  await post(ann, "one");
  await post(ann, "two");
  await post(bob, "mine");
  await call("/comments/1/vote", bob, { value: 1 });

  const tip = { kind: "leak", game: "Hades II", details: "A store page went up early today.", sourceUrl: "https://example.com/a" };
  assert.equal((await call("/tips", ann, { ...tip, sourceUrl: "javascript:alert(1)" })).status, 400);
  assert.equal((await call("/tips", ann, tip)).status, 201);
  assert.equal((await call("/moderation/tips/1", staff, { action: "accept", story: "nope" })).status, 400);
  await call("/moderation/tips/1", staff, { action: "accept", story: `${ORIGIN}/news/other-story` });

  const { rows } = (await call<{ rows: LeaderboardRow[] }>("/leaderboard?range=week")).data;
  assert.deepEqual(rows.map((r) => [r.name, r.points]), [["Ann", 13], ["Bob", 2]]);

  const profile = (await call<Profile>(`/members/${ann.id}`)).data;
  assert.equal(profile.rank, 1);
  assert.equal(profile.commentCount, 2);
  assert.deepEqual(profile.contributions.map((c) => c.storyTitle), ["Other story"]);
  const credit = (await call<{ tippedBy: { name: string } }>("/comments?story=other-story")).data.tippedBy;
  assert.equal(credit.name, "Ann");
});

test("followed games show on the profile, real ones only", async () => {
  const ann = await addMember("Ann");
  assert.equal((await call("/me/games", ann, { slug: "made-up", on: true })).status, 404);
  await call("/me/games", ann, { slug: "hades-2", on: true });
  await call("/me/games", ann, { slug: "hades-2", on: true });
  assert.deepEqual((await call<Profile>(`/members/${ann.id}`)).data.games, [{ slug: "hades-2", label: "Hades II" }]);
  await call("/me/games", ann, { slug: "hades-2", on: false });
  assert.deepEqual((await call<Profile>(`/members/${ann.id}`)).data.games, []);
});

test("names are unique and staff names are reserved", async () => {
  const ann = await addMember("Ann");
  await addMember("Bob");
  for (const name of ["bob", "Admin", "G a m i n g Shorts", "x", "<b>hi</b>", "free.com"]) {
    assert.notEqual((await call("/me", ann, { name, bio: "", platforms: [] })).status, 200, name);
  }
  assert.equal((await call("/me", ann, { name: "Ann", bio: "see my.shop", platforms: [] })).status, 400);
  const saved = await call<{ me: Me }>("/me", ann, { name: "Zoë 9", bio: "Hi", platforms: ["pc", "toaster"] });
  assert.equal(saved.data.me.name, "Zoë 9");
  assert.deepEqual(saved.data.me.platforms, ["pc"]);
});

test("a ban removes comments and signs out; deleting an account removes everything", async () => {
  const ann = await addMember("Ann", { trusted: 1 });
  const bob = await addMember("Bob", { trusted: 1 });
  const staff = await addMember("Boss", { staff: 1 });
  await post(ann, "spam");
  await post(bob, "fine");
  await call("/moderation/comments/1", staff, { action: "ban" });
  assert.deepEqual((await comments()).map((c) => c.body), ["fine"]);
  assert.equal((await call<{ me: Me | null }>("/me", ann)).data.me, null);

  await call("/me/delete", bob, {});
  assert.equal((await comments()).length, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE name = 'Bob'").get()!.n, 0);
});

test("only a valid Google token for this site is accepted", async () => {
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
  const pair = (await crypto.subtle.generateKey(algorithm, true, ["sign", "verify"])) as CryptoKeyPair;
  const jwk = { ...((await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey), kid: "k1" };
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const good = { iss: "https://accounts.google.com", aud: "client", sub: "123", exp: Date.now() / 1000 + 60 };

  async function check(claims: object, header: object = { alg: "RS256", kid: "k1" }, tamper = false) {
    const signed = `${encode(header)}.${encode(claims)}`;
    const signature = Buffer.from(await crypto.subtle.sign(algorithm.name, pair.privateKey, Buffer.from(signed))).toString("base64url");
    const sent = tamper ? `${encode(header)}.${encode({ ...claims, sub: "999" })}` : signed;
    return verifyGoogleToken(`${sent}.${signature}`, "client", async () => [jwk]);
  }

  assert.equal(await check(good), "123");
  assert.equal(await check({ ...good, aud: "another-site" }), null);
  assert.equal(await check({ ...good, iss: "https://evil.test" }), null);
  assert.equal(await check({ ...good, exp: 1 }), null);
  assert.equal(await check(good, { alg: "none", kid: "k1" }), null);
  assert.equal(await check(good, { alg: "RS256", kid: "k2" }), null);
  assert.equal(await check(good, undefined, true), null);
  assert.equal(await verifyGoogleToken("nonsense", "client", async () => [jwk]), null);
});

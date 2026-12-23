// Preview branch only, never merged: sample members, so the owner can click through
// the community before the real one (worker/community.ts) is live. Changes stay in this tab.
import cards from "../../data/cards.json";
import type { Comment, CommentPreview, FollowedGame, Me, Member, ModerationQueue, MyTip, Profile } from "@/types/community";

interface User extends Omit<Me, "staff"> { joinedAt: string; follows: number[] }
interface Post { id: number; user: number; story: string; parentId: number | null; body: string; spoiler: boolean; at: string; status: "live" | "pending" | "removed"; votes: number; myVote: -1 | 0 | 1 }
interface Tip extends MyTip { user: number; sourceUrl: string; reviewedAt: string }
interface State { users: User[]; posts: Post[]; tips: Tip[]; signedIn: boolean; nextId: number }

const ME = 1;
const KEY = "demo-community";
const titles = new Map(cards.map((c) => [c.slug, c.headline]));
const games = new Map(cards.filter((c) => c.game).map((c) => [c.game!, c.game_label!]));
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const follow = (...slugs: string[]): FollowedGame[] => slugs.filter((s) => games.has(s)).map((slug) => ({ slug, label: games.get(slug)! }));

function seed(): State {
  const user = (id: number, name: string, bio: string, platforms: Me["platforms"], days: number, follows: number[], g: FollowedGame[]): User =>
    ({ id, name, bio, platforms, joinedAt: hoursAgo(days * 24), follows, games: g });
  const post = (id: number, u: number, story: string, body: string, h: number, votes: number, parentId: number | null = null, extra: Partial<Post> = {}): Post =>
    ({ id, user: u, story, parentId, body, spoiler: false, at: hoursAgo(h), status: "live", votes, myVote: 0, ...extra });
  const silksong = "silksong-is-getting-a-second-free-expansion-steelslayer-in-2027";
  const kotor = "leak-scrapped-kotor-remake-let-you-romance-any-companion";
  const divinity = "divinity-original-sin-2-now-lets-old-and-new-consoles-play-together";
  const crusader = "crusader-kings-3-expansion-to-be-rewritten-after-ai-backlash";
  const witcher = "lady-gaga-wont-sing-in-the-witcher-4";
  return {
    signedIn: true,
    nextId: 100,
    users: [
      user(ME, "Sample You", "This is how your own profile looks. Edit it on the account page.", ["pc", "playstation"], 2, [2], follow("the-witcher-4", "palworld")),
      user(2, "PixelKate", "Metroidvanias, racing games and far too many roguelikes.", ["pc", "switch"], 20, [3], follow("hollow-knight-silksong", "divinity-original-sin-2", "palworld", "marathon")),
      user(3, "Mossy", "Here for the RPG news.", ["xbox"], 15, [2], follow("star-wars-knights-of-the-old-republic-remake", "crusader-kings-3")),
      user(4, "QuietNova", "", ["playstation", "vr"], 9, [2, 3], follow("resident-evil-requiem", "marvels-wolverine")),
      user(5, "Halberd", "Strategy first.", ["pc"], 6, [], follow("crusader-kings-3")),
    ],
    posts: [
      post(1, 2, silksong, "Free, too. My 2027 is already booked.", 5, 8),
      post(2, 4, silksong, "I still haven't beaten the last one.", 4, 5, 1),
      post(3, 3, silksong, "I'd be happy with another soundtrack alone.", 3, 3),
      post(4, 3, kotor, "Take it with a grain of salt, but I'd have loved this.", 6, 4),
      post(5, 2, divinity, "Finally, my group can play together.", 7, 6),
      post(6, 5, crusader, "Good call. The writing is why I play it.", 5, 7),
      post(7, 3, crusader, "Better late than never.", 4, 2, 6),
      post(8, 4, witcher, "Now I want to hear it anyway.", 2, 3),
      post(9, 5, witcher, "My guess for the ending is in here.", 1, 0, null, { spoiler: true }),
      post(10, 5, divinity, "Is there a list of the platforms somewhere?", 1, 0, null, { status: "pending" }),
    ],
    tips: [
      { id: 50, user: 2, kind: "leak", game: "Star Wars: Knights of the Old Republic Remake", details: "A YouTube channel shared details of the cancelled version.", sourceUrl: "https://example.com/", status: "accepted", story: kotor, createdAt: hoursAgo(12), reviewedAt: hoursAgo(8) },
      { id: 51, user: 3, kind: "news", game: "Crusader Kings III", details: "The director posted about the expansion's writing.", sourceUrl: "https://example.com/", status: "accepted", story: crusader, createdAt: hoursAgo(11), reviewedAt: hoursAgo(9) },
      { id: 52, user: 4, kind: "news", game: "Palworld", details: "Sample tip: a new update was mentioned in an interview.", sourceUrl: "https://example.com/", status: "pending", story: null, createdAt: hoursAgo(2), reviewedAt: "" },
    ],
  };
}

function load(): State {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as State;
  } catch {}
  return seed();
}

const fail = (message: string): never => { throw new Error(message); };

export async function demoApi(path: string, body?: Record<string, unknown>): Promise<unknown> {
  const s = load();
  const url = new URL(path, "https://demo.invalid");
  const id = Number(url.pathname.match(/\/(\d+)/)?.[1] ?? 0);
  const route = `${body ? "POST" : "GET"} ${url.pathname.replace(/\/\d+/, "/:id")}`;
  const result = handle(s, route, id, url.searchParams, body ?? {});
  if (body) {
    try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }
  return result;
}

function handle(s: State, route: string, id: number, query: URLSearchParams, body: Record<string, unknown>): unknown {
  const byId = (n: number) => s.users.find((u) => u.id === n) ?? fail("That member no longer exists.");
  const member = (n: number): Member => ({ id: n, name: byId(n).name, staff: false });
  const live = s.posts.filter((p) => p.status === "live");
  const events = (n: number) => {
    const stories = new Set(live.filter((p) => p.user === n).map((p) => p.story));
    const upvotes = live.filter((p) => p.user === n).reduce((sum, p) => sum + p.votes + (p.myVote === 1 ? 1 : 0), 0);
    const tips = s.tips.filter((t) => t.user === n && t.status === "accepted").length;
    return { stories: stories.size, upvotes, tips, points: stories.size * 2 + upvotes + tips * 10 };
  };
  const board = s.users.map((u) => ({ ...member(u.id), ...events(u.id) })).filter((r) => r.points > 0).sort((a, b) => b.points - a.points);
  const preview = (p: Post, whole = false): CommentPreview =>
    ({ id: p.id, story: p.story, storyTitle: titles.get(p.story) ?? "", body: p.spoiler && !whole ? "" : p.body, spoiler: p.spoiler, createdAt: p.at, author: member(p.user) });
  const newest = (list: Post[]) => [...list].sort((a, b) => b.at.localeCompare(a.at)).map((p) => preview(p));
  const me = (): Me => {
    const u = byId(ME);
    return { id: ME, name: u.name, bio: u.bio, platforms: u.platforms, games: u.games, staff: location.pathname.startsWith("/moderation") };
  };
  const post = () => s.posts.find((p) => p.id === id) ?? fail("That comment has been removed.");

  switch (route) {
    case "GET /me": return { me: s.signedIn ? me() : null, googleClientId: "" };
    case "GET /comments": {
      const story = query.get("story");
      const tip = s.tips.find((t) => t.story === story && t.status === "accepted");
      const comments: Comment[] = [...s.posts]
        .filter((p) => p.story === story && (p.status === "live" || (p.status === "pending" && p.user === ME)))
        .sort((a, b) => b.id - a.id)
        .map((p) => ({ id: p.id, parentId: p.parentId, body: p.body, spoiler: p.spoiler, createdAt: p.at, pending: p.status === "pending", score: p.votes + p.myVote, myVote: p.myVote, mine: p.user === ME, author: { ...member(p.user), points: events(p.user).points } }));
      return { comments, tippedBy: tip ? member(tip.user) : null };
    }
    case "GET /activity": return { comments: newest(live) };
    case "GET /activity/following": return { comments: newest(live.filter((p) => byId(ME).follows.includes(p.user))) };
    case "GET /leaderboard": return { rows: board.map((r) => ({ id: r.id, name: r.name, staff: false, points: r.points, comments: r.stories, tips: r.tips })) };
    case "GET /members/:id": {
      const u = byId(id);
      const e = events(id);
      const own = live.filter((p) => p.user === id);
      const profile: Profile = {
        ...member(id), bio: u.bio, platforms: u.platforms, games: u.games, joinedAt: u.joinedAt,
        points: e.points, rank: e.points ? board.findIndex((r) => r.id === id) + 1 : null, commentCount: own.length, upvotes: e.upvotes, tipCount: e.tips,
        followers: s.users.filter((x) => x.follows.includes(id)).length, following: u.follows.length,
        isMe: s.signedIn && id === ME, followedByMe: byId(ME).follows.includes(id),
        contributions: s.tips.filter((t) => t.user === id && t.status === "accepted").map((t) => ({ kind: t.kind, story: t.story!, storyTitle: titles.get(t.story!) ?? "", reviewedAt: t.reviewedAt })),
        recent: newest(own),
      };
      return profile;
    }
    case "POST /members/:id/follow": {
      const u = byId(ME);
      u.follows = u.follows.filter((n) => n !== id).concat(body.on ? id : []);
      return { followedByMe: !!body.on, followers: s.users.filter((x) => x.follows.includes(id)).length };
    }
    case "POST /me/games": {
      const u = byId(ME);
      u.games = u.games.filter((g) => g.slug !== body.slug).concat(body.on ? follow(String(body.slug)) : []);
      return { games: u.games };
    }
    case "POST /me": {
      if (s.users.some((u) => u.id !== ME && u.name.toLowerCase() === String(body.name).toLowerCase())) fail("That name is taken.");
      Object.assign(byId(ME), { name: body.name, bio: body.bio, platforms: body.platforms });
      return { me: me() };
    }
    case "POST /sign-out": case "POST /me/delete": s.signedIn = false; return {};
    case "POST /comments": {
      const text = String(body.body ?? "").trim();
      if (text.length < 2) fail("Your comment is too short.");
      const parent = s.posts.find((p) => p.id === body.parentId);
      s.posts.push({ id: s.nextId++, user: ME, story: String(body.story), parentId: parent ? parent.parentId ?? parent.id : null, body: text, spoiler: body.spoiler === true, at: hoursAgo(0), status: "live", votes: 0, myVote: 0 });
      return { pending: false };
    }
    case "POST /comments/:id/vote": { const p = post(); p.myVote = body.value as Post["myVote"]; return { score: p.votes + p.myVote, myVote: p.myVote }; }
    case "POST /comments/:id/report": return {};
    case "POST /comments/:id/delete": post().status = "removed"; return {};
    case "GET /tips": return { tips: s.tips.filter((t) => t.user === ME).reverse() };
    case "POST /tips":
      if (String(body.details ?? "").trim().length < 20) fail("Your tip is too short.");
      s.tips.push({ id: s.nextId++, user: ME, kind: body.kind as Tip["kind"], game: String(body.game ?? ""), details: String(body.details), sourceUrl: String(body.sourceUrl), status: "pending", story: null, createdAt: hoursAgo(0), reviewedAt: "" });
      return {};
    case "GET /moderation": {
      const queue: ModerationQueue = {
        comments: s.posts.filter((p) => p.status === "pending").map((p) => ({ ...preview(p, true), status: "pending", reports: 0 })),
        tips: s.tips.filter((t) => t.status === "pending").map((t) => ({ id: t.id, kind: t.kind, game: t.game, details: t.details, createdAt: t.createdAt, sourceUrl: t.sourceUrl, author: member(t.user) })),
      };
      return queue;
    }
    case "POST /moderation/comments/:id": post().status = body.action === "approve" ? "live" : "removed"; return {};
    case "POST /moderation/tips/:id": {
      const tip = s.tips.find((t) => t.id === id) ?? fail("That tip no longer exists.");
      const story = String(body.story ?? "").trim().replace(/^.*\/news\//, "");
      if (body.action === "accept" && !titles.has(story)) fail("Add the address of the published story.");
      Object.assign(tip, body.action === "accept" ? { status: "accepted", story, reviewedAt: hoursAgo(0) } : { status: "declined" });
      return {};
    }
  }
  return fail("Not found.");
}

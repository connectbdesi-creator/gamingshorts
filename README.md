# GamersHUD

A video game news aggregator: each story is a summary of 60 words or fewer, with every outlet covering it, what each one adds, and links to their reports.

## How it works

1. **Collect.** `.github/workflows/ingest.yml` reads RSS feeds from gaming outlets about every two hours, drafts summaries with AI, groups coverage of the same news, and adds the drafts to `data/pending.json`.
2. **Review.** Nothing is published until it is approved with `pnpm review`. A draft that copies the source's wording is flagged and has to be rewritten first.
3. **Publish.** Approved stories go to `data/cards.json` and stay there. The site is exported as plain files (`out/`), so any static host can serve it. Every push to `main` is built and deployed to gamershud.com by Cloudflare (Workers & Pages > gamershud > Settings > Build), database changes included.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | Local dev server |
| `pnpm build` | Export the site to `out/` |
| `pnpm preview` | Run the built site with the community API and a local database |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Checks |
| `pnpm feeds` | Check that every news feed still works |
| `pnpm pictures` | Check that every story picture still loads |
| `pnpm indexnow` | After a deploy: tell Bing and others about new stories |
| `pnpm ingest` | Collect and draft once |
| `pnpm review` | List drafts waiting for review |
| `pnpm review decisions.json` | Approve, reject or add stories, and mark the day's lead story (format in `scripts/review.ts`) |

Settings are described in `.env.example`; all are optional. The site's name and address are set in `src/lib/site.ts`.

## Search and AI assistants

- `pageMetadata()` gives a page its title, description, address and share card. `src/lib/schema.ts` holds the structured data, and `/about` lists the news sources from `scripts/ingest/sources.ts`.
- `/sitemap.xml`, `/news-sitemap.xml` (last 48 hours), `/feed.xml`, `/llms.txt` and `/llms-full.txt` are built from the reviewed stories.
- `src/lib/indexing.ts` decides which pages search engines may index. The sitemaps and IndexNow follow the same rules.
- Cloudflare can add its own robots.txt rules and block AI crawlers. Both must be off for gamershud.com, or assistants cannot quote the site.
- Visits are counted by Cloudflare Web Analytics (no cookies, no code here) and by Google Analytics (`src/lib/analytics.ts`), which asks first in Europe and the UK.

## Community

Comments, profiles, followed games, top commenters and tips run on one Cloudflare Worker (`worker/`) with a D1 database (`migrations/`). The pages stay static and call `/api/*`.

- **Sign-in** is Google only. We store Google's account number, never the name, email or photo. No password or client secret is involved.
- **Moderation:** a first comment, and any comment with a link, waits for approval. Three reports hide a comment. Staff decide at `/moderation`.
- **Tips** are private until a staff member links one to the story it led to. The story and the member's profile then show the credit.
- **Votes and counts:** stories and games can be voted on. Triggers keep the totals in `pages`, so lists read one small table.
- **Player reviews** are comments with stars, one per member and game, open once a game is out (`isRatable`).
- **AI moderator:** the "GamersHUD AI" account, always marked as AI. What it may answer, and how: `docs/moderator.md`.
- **Notifications** for replies show in the header, and as browser notifications for members who turn them on (`worker/push.ts`).
- **Story alerts** need no account: the day's top story, or stories about followed games, sent between 8 AM and 10 PM the reader's time (`worker/alerts.ts`). Readers turn them on at `/app`, which also explains how to install the site as an app. The Worker compares `/alerts.json` with the stories it has seen, so publish a batch in one push. Correcting a published story alerts nobody, as long as its `id` stays the same. `SELECT * FROM alert_days` shows how many were sent and opened.
- **Following a game** we have never covered works too: `/games.json` lists the ones we know, and a reader can add any other by its title. The alert then depends on `gameSlug()` giving the story the same slug.
- **Limits:** a free Worker can send 40 notifications every five minutes, about 480 an hour. Past roughly 3,000 subscribers, move to the paid plan and raise `PUSHES_PER_RUN`.
- **Points** are worked out from comments, upvotes and tips by the `point_events` view, so nothing can drift out of step.

How it was set up:

1. `wrangler d1 create gamershud-community`, put its id in `wrangler.jsonc`, then `wrangler d1 migrations apply gamershud-community --remote`.
2. In Google Cloud, create an OAuth client for a web application, add the site's address as an authorized JavaScript origin, and put the client ID in `GOOGLE_CLIENT_ID` in `wrangler.jsonc`.
3. Sign in on the site, then make that account staff: `UPDATE users SET staff = 1 WHERE name = '...'`.

## Rules worth keeping

- We are an aggregator, not a publisher: short summaries that send readers to the outlets. Don't expand stories into articles.
- **Outlets:** look for at least two that cover the same news, read each one, and give each a `note` on what it adds. When they disagree on a fact, check the official source and use what it says. A story with one outlet can be published, but stays out of search until a second is added with the `update` action.
- Never delete a published story: its address is permanent.
- **Pictures:** every story has a real one, with a credit. Stories use the game's picture from RAWG; when there is none, or the story isn't about a game, give it an `image` from an official source (a store page, a press site, the platform holder's blog) or a freely licensed photo, and two stories side by side never share one. Never use a news outlet's or photo agency's picture: a credit is not permission.
- **Checking pictures without a browser:** find Steam pictures through `https://store.steampowered.com/api/appdetails?appids=<id>`. Before pushing to `main`, push the stories to the `check/pictures` branch and run "Check story pictures" on it: it loads every picture and fails if one is missing or over 1 MB. That branch never goes live.
- News only, for gamers in Western countries: no guides, how-tos, deals, prices or rankings. Dates and spelling follow US style.
- Every game and platform gets equal room: no single game in the menu.
- Leaks go in the `leaks` category, which marks them unconfirmed. Never publish stolen files or leaked footage.
- Colours and type are set once, in `src/app/globals.css`. Use its tokens rather than one-off colours.
- Use `gameSlug()` for every game name, so "GTA 6" and "Grand Theft Auto VI" share one page.
- Put structured data on a page only through `JsonLd`, which escapes text from outside feeds.
- **Release dates:** RAWG is often late or wrong. When a story reports a date, a delay or a new platform, add or change the game in `data/release-dates.json`, which wins over RAWG. A new game there needs its official `image`, and `featured` puts the biggest ones at the top of the release calendar. Never let a game page state a date its own stories contradict.
- RAWG's free tier requires the credit link shown beside its data.

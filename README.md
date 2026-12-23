# GamingShorts

Video game news in 60 words or fewer, each story linked to the outlet that reported it.

## How it works

1. **Collect.** `.github/workflows/ingest.yml` reads RSS feeds from gaming outlets about every two hours, drafts summaries with AI, groups coverage of the same news, and adds the drafts to `data/pending.json`.
2. **Review.** Nothing is published until it is approved with `pnpm review`. A draft that copies the source's wording is flagged and has to be rewritten first.
3. **Publish.** Approved stories go to `data/cards.json` and stay there. The site is exported as plain files (`out/`), so any static host can serve it. `wrangler.jsonc` is set up for Cloudflare.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | Local dev server |
| `pnpm build` | Export the site to `out/` |
| `pnpm lint`, `pnpm test` | Checks |
| `pnpm ingest` | Collect and draft once |
| `pnpm review` | List drafts waiting for review |
| `pnpm review decisions.json` | Approve or reject them (format in `scripts/review.ts`) |

Settings are described in `.env.example`; all are optional except `NEXT_PUBLIC_SITE_URL` in production. The site's name is set in `src/lib/site.ts`.

## Rules worth keeping

- Never delete a published story: its address is permanent.
- Never show a news outlet's photo. Stories use the game's picture from RAWG, or our own artwork when there is none (`src/components/media/story-art.tsx`). The footer must keep its RAWG credit link.
- News only, for gamers in Western countries: no guides, how-tos, deals, prices or rankings. Dates and spelling follow US style.
- Colours and type are set once, in `src/app/globals.css`. Use its tokens rather than one-off colours.
- Use `gameSlug()` for every game name, so "GTA 6" and "Grand Theft Auto VI" share one page.
- Put structured data on a page only through `JsonLd`, which escapes text from outside feeds.
- RAWG's free tier requires the credit link shown beside its data.

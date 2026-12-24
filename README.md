<p align="center">
  <img src="docs/logo.svg" alt="Intermission (幕間): Every story has a hard middle. Yours isn't over." width="100%">
</p>

# Intermission

A small website for hard days. Pick what you're going through, and it shows a comforting line from a movie, series or anime, styled like a film subtitle over a still from that title.

No accounts, no ads, no tracking. Saved quotes stay in your browser.

**Live site:** [intermission-ivory.vercel.app](https://intermission-ivory.vercel.app)

<p align="center">
  <img src="docs/screenshot-home.png" alt="Home page: the tagline over a striped sunset" width="49%">
  <img src="docs/screenshot-moods.png" alt="Eleven mood cards, from Heartbreak to Need perspective" width="49%">
</p>
<p align="center">
  <img src="docs/screenshot-end-card.png" alt="End card after the last quote of a mood, with Pop and Fizz on a couch" width="49%">
  <img src="docs/screenshot-mobile.png" alt="Home page on a phone" width="22%">
</p>

## Features

- **Eleven moods**, from Heartbreak to Need perspective. Each one plays a quote at a time over a still from its title, with letterbox bars and a subtitle-style reveal.
- **No repeats in a visit.** The player remembers what you've seen. Filter by movies, series or anime, move with the arrow keys or a swipe, and press S to save.
- **Quote of the day**, the same for everyone on a given UTC day, and a "Surprise me" button.
- **Sharing.** Every quote has its own page and Open Graph image. Share opens the phone's share sheet, copies a link, or downloads a post (1080x1350) or story (1080x1920) image.
- **Saved quotes** live in localStorage. You can also browse by title, and a "Watch it when you're ready" card shows each title's poster and tagline with a link to TMDB or AniList.
- **Spoilers** stay blurred until tapped, and never show in link previews.
- **Help is one tap away.** Every page links to a help page with free, confidential helplines by country.
- **Accessible:** full keyboard support, visible focus, AA contrast over the stills, and animations turn off for people who ask for reduced motion.
- **Owner tools** that only exist while running `npm run dev`: type in a quote yourself, or review quotes the collector found and approve them.

## Tech stack

Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, Motion, Zod and Vitest. Stills and posters come from the TMDB API, anime art and colors from AniList. Hosted on Vercel.

## How it works

- **Quotes** live in `data/quotes.json`. A Zod schema checks the file before every build. Error messages name the entry and the problem, never the quote text.
- **Pages are prerendered.** Media is fetched once per title and cached with `"use cache"`: for days normally, and for minutes after an API failure so it retries soon. A failing API never breaks a page.
- **Images** fall back in order: a pinned still, one of the title's top TMDB backdrops (picked by a hash of the quote id, so quotes from one title get different stills), the AniList banner or cover, then a gradient in the title's accent color. A custom `next/image` loader maps widths to TMDB's own image sizes, so no image optimizer is needed.
- **Browser state** (saved quotes, what you've seen) uses small `useSyncExternalStore` stores over localStorage and sessionStorage. The server renders the opening quote, so hydration always matches.
- **Quote of the day** steps through the list with a stride that shares no factor with its length, so every quote comes up once every n days and never twice in a row.
- **Share images** are rendered on the server with `next/og` and self-hosted fonts.
- **SEO:** page titles and descriptions, canonical URLs, a sitemap of every page, robots rules, and JSON-LD (WebSite, BreadcrumbList, Quotation).

### Getting quotes in

Quotes are not pulled live from an API. The free tiers are rate-limited, the APIs have no moods, and some lines are too dark for someone having a bad night. Instead:

1. `npm run collect` fetches candidates from Wikiquote, Animechan and a few show quote APIs into `data/candidates.json`, which git ignores. It respects rate limits, skips what it already has, and prints counts only.
2. `npm run ocr` reads the text in your own screenshots with Tesseract, on your machine.
3. `/dev/review` suggests moods from the words in each line, flags dark words, and lets you approve or reject. Approved quotes move into `data/quotes.json`.
4. `/dev/add` is for typing a quote yourself, with a TMDB title search and a still picker.

A lock file keeps the dev server and the collector from overwriting each other. Quotes must be word for word and credited to the character, title and year; anime uses the official English sub or dub. Lines that romanticize revenge, self-harm or giving up are left out.

## Run it locally

You need Node.js 22.12 or newer and a free TMDB account.

```bash
npm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

In `.env.local`, paste your TMDB **API Read Access Token** (themoviedb.org, Settings → API) after `TMDB_READ_TOKEN=`. Without it the site still runs, with gradients instead of stills.

| Variable | Used for |
|---|---|
| `TMDB_READ_TOKEN` | Stills, posters and taglines |
| `SITE_URL` | Absolute URLs in share links and Open Graph images. Optional on Vercel |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console's HTML tag check. Optional |
| `SCREENSHOTS_DIR`, `COLLECTOR_CONTACT`, `ANIMECHAN_API_KEY` | Owner tools only. Optional |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server, including the owner tools at `/dev/add` and `/dev/review` |
| `npm run build` | Validate `data/quotes.json`, then build |
| `npm run check` | Lint, type-check and run the tests |
| `npm run validate` | Check `data/quotes.json` against the schema |
| `npm run collect -- --list` | Collect candidates for every title in `data/collect-list.json`. Add `--wait` to keep going through rate limits |
| `npm run ocr` | Read your screenshots into candidates |

`npx tsx scripts/check-media.ts` checks the TMDB and AniList connection. `npx tsx scripts/fetch-fonts.ts` refreshes the self-hosted fonts after you add Japanese text to the UI.

## Tests

Vitest covers the quote schema (including the real data file), the no-repeat player, the quote of the day, the image fallback chain and loader, API errors (rate limits, timeouts, bad JSON), the Wikiquote parser, the show sources, OCR text cleanup, mood suggestions and the owner tools' file writes. Tests use made-up quotes only.

## Deploy

The site runs on Vercel's free plan. Import the GitHub repository in Vercel, add `TMDB_READ_TOKEN` as an environment variable, and deploy. Every push to `main` deploys again.

To appear in Google search, add the site in [Google Search Console](https://search.google.com/search-console), verify it with the HTML tag method (put the token in `GOOGLE_SITE_VERIFICATION` and redeploy), and submit `/sitemap.xml`.

## Project structure

| Path | What's there |
|---|---|
| `app/` | Pages, Open Graph and share image routes, sitemap, robots, and the owner tools under `app/dev/` |
| `components/` | UI components; `components/dev/` holds the owner tools |
| `lib/quotes/` | Schema, parsing, ids, title grouping and page data |
| `lib/media/` | TMDB and AniList clients, the image fallback chain and loader |
| `lib/select/` | Player logic and the quote of the day |
| `lib/storage/` | localStorage and sessionStorage stores |
| `lib/collector/` | Quote sources, the Wikiquote parser, mood suggestions, OCR text cleanup |
| `lib/share/` | Server-rendered share cards |
| `lib/dev/` | Owner tool helpers: the shared file lock and quote file writes |
| `lib/site.ts`, `lib/moods.ts` | Site name, tagline and credits; the eleven moods |
| `data/` | `quotes.json` and the collector's title list |
| `scripts/` | Collector, OCR, validation, font download and API check |
| `tests/` | Vitest tests |

## Credits

- Stills, posters and taglines: [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Anime art and colors: [AniList](https://anilist.co).
- Candidate quotes: [Wikiquote](https://en.wikiquote.org) (CC BY-SA 4.0, credited on each quote's page) and [Animechan](https://animechan.io).
- Fonts: Dela Gothic One, Zen Kaku Gothic New and DotGothic16, under the SIL Open Font License.
- Helplines: [Find A Helpline](https://findahelpline.com).
- Quotes, stills and posters belong to their rights holders.

Made by Rahul ([@iamrahulmahato](https://www.instagram.com/iamrahulmahato/)).

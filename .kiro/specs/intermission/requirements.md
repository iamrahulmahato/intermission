# Requirements: Intermission (working name "Second Act")

A free, non-commercial website for people going through a hard time: a breakup, feeling low, or feeling stuck while everyone else moves ahead. They pick what they're going through and get a comforting quote from a movie, series, or anime, shown like a film subtitle over a still from that title.

- Name: **Intermission** (幕間, "the pause between acts"). The working name "Second Act" can be restored in `lib/site.ts`.
- Tagline: "Every story has a hard middle. Yours isn't over."
- Audience: people having a bad day or a bad season, usually on a phone, often late at night. They want to feel understood, not lectured. Everything is calm, fast, and simple.

The content rules in `.kiro/steering/content-rules.md` apply to everything below.

## 1. Quote data

1.1 Quotes live in `data/quotes.json` and are validated with Zod at build time. An invalid entry fails the build with a message that names the entry (index and id) and the problem. The message never includes quote text.

1.2 Entry format (placeholder values):

```json
{
  "id": "example-movie-placeholder-quote-1",
  "text": "Placeholder quote 1",
  "character": "Example Character",
  "title": "Example Movie",
  "year": 2000,
  "type": "movie",
  "tmdb": null,
  "anilistId": null,
  "moods": ["heartbreak", "lost"],
  "context": "An example context line.",
  "spoiler": false,
  "translation": null,
  "backdropPath": null,
  "verified": false
}
```

1.3 Field rules:
- `id`: unique kebab-case.
- `type`: "movie", "series", or "anime". "series" covers live-action and non-anime animated TV.
- `tmdb`: `{ "id": number, "mediaType": "movie" | "tv" }` or null. A movie uses mediaType "movie", a series uses "tv", and an anime can be either (an anime film is type "anime" with mediaType "movie").
- `translation`: "sub" or "dub" is required for anime. Other types may set it for non-English titles, otherwise null.
- `backdropPath`: a TMDB file path (starting with "/") that pins a specific still, or null to pick one automatically.
- `moods`: one or more mood slugs, no duplicates.
- `source` (optional): `{ "name": string, "url": string | null, "license": string | null }`, for quotes that came from Wikiquote or Animechan.
- `verified`: quotes added through `/dev/add` are true. Approved candidates are true only if the owner ticks "wording checked".

1.4 The file starts with two placeholder entries ("Placeholder quote 1" and "Placeholder quote 2", titles "Example Movie" and "Example Anime") so the schema and pages work.

1.5 The agent never edits or prints `data/quotes.json` or `data/candidates.json`. Format changes happen through scripts in `scripts/`.

1.6 In development only, quotes with `verified: false` show a small "unverified" badge.

## 2. Moods

| slug | label | line under the label |
|---|---|---|
| heartbreak | Heartbreak | They left, and it still hurts. |
| feeling-low | Feeling low | Everything feels heavy today. |
| left-behind | Left behind | Everyone's moving ahead except me. |
| lonely | Lonely | I feel alone, even around people. |
| failed | Failed or rejected | I tried, and it didn't work out. |
| lost | Lost | I don't know where my life is going. |
| overthinking | Overthinking | My mind won't switch off. |
| missing-someone | Missing someone | I miss someone I can't get back. |
| burnt-out | Burnt out | I'm tired of trying. |
| not-enough | Not good enough | Everyone seems better than me. |
| perspective | Need perspective | I want to see things differently. |

The last mood was added later for thought-provoking lines. It follows the same content rules: reflective, never bleak.

## 3. Pages

3.1 Home `/`: tagline, mood cards, "Quote of the day" (the same for everyone on a given UTC day), a "Surprise me" button, and "A note from Rahul" (see 3.11).

3.2 Mood page `/mood/[slug]`:
- One quote at a time, full screen, styled like a film subtitle over the still, with a credit line (character, title, year).
- Buttons: Another one, Save, Share, Copy. Swipe on phones, arrow keys on desktop.
- Filter: All / Movies / Series / Anime.
- No quote repeats until every quote in that mood has been shown (tracked in sessionStorage).
- After the last one, a gentle end card offers: save a favorite, try another mood, start over, or talk to someone. It also shows the maker's note of the day.
- A mood with no quotes shows a calm empty state.

3.3 Under each quote, a "Watch it when you're ready" card: poster, title, year, and the TMDB tagline (or the first sentence of the overview when there is no tagline).

3.4 Quote permalink `/q/[id]` with a dynamic Open Graph image.

3.5 Share: the native share sheet on phones (Web Share API), a copy-link fallback, and "Download image" in post (1080x1350) and story (1080x1920) sizes, generated on the server with `next/og` `ImageResponse`.

3.6 Favorites `/favorites`, saved in localStorage only.

3.7 Browse by title: `/titles` (poster grid) and `/titles/[slug]` (all quotes from one title).

3.8 Help `/help`, plus a "Need to talk to someone?" link in the footer of every page and on the end card. It points to https://findahelpline.com (free, confidential helplines by country) and tells people to contact local emergency services if they're in immediate danger. Calm wording, no pop-ups.

3.9 About `/about`: why the site exists, plus credits for every data and image source.

3.10 Spoilers: quotes with `spoiler: true` stay blurred until tapped, on every page. Their Open Graph and share images do not show the text.

3.11 The maker: the footer of every page says "Made with ♥ by @iamrahulmahato", linking to https://www.instagram.com/iamrahulmahato/. The home page and the end card show one short note from the maker, changing once a day (UTC). The notes live in `lib/site.ts` (`makerNotes`). They are the owner's own words, never quotes from a title, and follow the voice rules: warm, short, no toxic positivity, no lecturing.

## 4. Developer tools (development only, 404 in production)

4.1 `/dev/add`: the owner types a quote and the character, searches the title on TMDB, picks moods, optionally pins a still, and saves. Saving appends the quote to `data/quotes.json` with `verified: true`. A side panel shows the owner's screenshots from `some-personal-quote-collection/QUOTES` so they can type quotes from them.

4.2 `/dev/review`: the owner tags moods, fills missing fields, and approves or rejects collector candidates. Approving moves the candidate into `data/quotes.json`. Rejecting removes it and remembers it so the collector does not fetch it again. Moods are pre-filled from hint words in the line: at most two, and a second mood only when it is at least half as strong as the first. "Need perspective" is a fallback, used when no other mood matches or added when the line is clearly reflective. The owner can change any suggestion before approving.

4.3 Server actions behind these pages refuse to run outside development.

## 5. Quote collector

5.1 `npm run collect -- "<title>"` fetches candidate quotes for one title (Animechan for anime, Wikiquote for movies and series) and saves them straight into `data/candidates.json` with empty moods and `verified: false`.

5.2 It respects rate limits (Animechan's free tier allows 10 requests per hour per IP), skips titles it already fetched (unless `--force`), and skips quotes already in either file or previously rejected.

5.3 It prints only counts, never quote text.

5.4 Wikiquote text is CC BY-SA, so candidates from Wikiquote keep a `source` with the page URL and license, and the site credits it.

## 6. External APIs

6.1 All API calls run in server code only. Keys live in `.env.local`, are listed in `.env.example`, and never use the `NEXT_PUBLIC_` prefix.

6.2 Media is fetched once per title (not once per quote) and cached for a day. An API failure never breaks a page.

6.3 TMDB is the main source of stills and posters (Bearer token in `TMDB_READ_TOKEN`). Stills come from `/movie/{id}/images` or `/tv/{id}/images` with `include_image_language=null,en`, preferring backdrops with no language, then wide, high-resolution, highly voted ones. A missing TMDB id is looked up by title and year, and the found id is logged so the owner can add it.

6.4 Images use a custom `next/image` loader that maps the requested width to TMDB's own sizes (backdrops: w300, w780, w1280, original; posters: w185, w342, w500, w780, original).

6.5 AniList GraphQL is the fallback for anime images (`bannerImage`, `coverImage.extraLarge`) and supplies `coverImage.color` as the accent color.

6.6 If no image is available, a soft gradient in the accent color is shown. A broken image is never shown.

6.7 TMDB attribution (logo and the notice "This product uses the TMDB API but is not endorsed or certified by TMDB.") appears in the footer and on `/about`.

6.8 Jikan is not used.

## 7. Design

7.1 Dark and cinematic: near-black background, warm off-white text, warm amber accent (AniList's cover color for anime when available).

7.2 Full-bleed still with a gradient scrim so text always passes WCAG AA contrast.

7.3 Film grain, letterbox bars that slide in when the quote changes, and a slow Ken Burns zoom. Only transform and opacity are animated. All motion turns off under `prefers-reduced-motion`.

7.4 Mobile-first with large tap targets. Fonts load with `next/font`.

## 8. Quality

8.1 WCAG 2.2 AA, full keyboard support, visible focus, quotes in `<blockquote>` with `<cite>`, alt text like "Still from Example Movie (2000)".

8.2 Lighthouse mobile 90+ for performance and accessibility. The first still loads with priority, the rest lazily.

8.3 Vitest covers: the schema against the real `data/quotes.json`, the no-repeat shuffle, quote-of-the-day selection, the image fallback chain (TMDB, then AniList, then gradient), and API error handling. Tests use made-up quotes.

8.4 Each task ends with lint, type-check, and tests passing.

8.5 A beginner-friendly README covers getting a TMDB token, running locally, adding a quote, running the collector, and deploying to Vercel.

## 9. Out of scope

User accounts, a database, comments or social features, ads, analytics, an AI chatbot, scraping sites that forbid it, and hosting or streaming video clips.

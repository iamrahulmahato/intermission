# Design: Intermission

## Concept

An intermission is the pause between two halves of a film. The site is that pause on a hard night: you sit down, a still fades in, a line appears like a subtitle, and the second half is still yours. The Japanese name 幕間 (makuai, "between the curtains") nods to anime eyecatches, the little cards shown halfway through an episode.

## Visual system

Inspired by the owner's `inspire/` folder (poster-style anime landing pages, red-sun motifs, sticker badges, cozy couch animations, jelly and toy-like motion), toned down for people who are tired and sad.

**Color**

| Token | Hex | Use |
|---|---|---|
| ink | `#0D0C0B` | page background |
| ink-2 | `#161412` | cards, sheets |
| ink-3 | `#211E1B` | raised surfaces |
| bone | `#F0ECE6` | main text |
| bone-dim | `#B8B0A5` | secondary text (about 9:1 on ink) |
| amber | `#F2A541` | accent, focus ring, primary button |
| ember | `#E2683C` | the "sun" disc, small highlights |

Each mood has a muted signal color used for its number, stripe, and the sun disc on its page. Anime quotes use AniList's cover color as the accent when available.

**Type** (self-hosted with `next/font/local`, downloaded once by `scripts/fetch-fonts.ts`, so builds never depend on Google Fonts)
- Dela Gothic One: display (logo, mood names, big numbers).
- Zen Kaku Gothic New: body text and the subtitle-style quote.
- DotGothic16: small labels such as "No.03 · 孤独", like a film slate.
- Japanese glyphs come from tiny subset files that contain only the characters the UI uses.

**Motifs**
- A low ember sun disc behind the home headline that rises slowly on load.
- Numbered sections ("01 · 気分 · What are you going through?").
- Bilingual mood labels (Japanese marked `lang="ja"` and hidden from screen readers when decorative).
- A ticket stub for "Watch it when you're ready" (perforated edge, "ADMIT ONE").
- A rotating ring of text around the "Surprise me" button.
- Pop and Fizz, a popcorn bucket and a soda cup on a couch, on the end card and empty states. They blink and sip.
- Film grain over everything at very low opacity.

**Motion** (Motion for React, only `transform` and `opacity`)
- Letterbox bars slide in (`scaleY`) when the quote changes.
- Slow Ken Burns zoom on the still (`scale`, `translate`).
- Subtitle words fade in one after another, like karaoke lyrics.
- Jelly press on buttons and cards (spring `scale`).
- Sticker badges drop in with a small spring rotation.
- `MotionConfig reducedMotion="user"` plus a CSS media query switch everything off under `prefers-reduced-motion`.

## Architecture

Next.js 16 App Router with `cacheComponents` and `partialPrefetching` (the 16.5 defaults), TypeScript strict, Tailwind CSS v4 through `@tailwindcss/turbopack`.

```
app/                 routes (pages, OG images, share-image route handlers)
components/          UI (server components by default, "use client" where needed)
lib/site.ts          name, tagline, URLs: the one place to rename the site
lib/moods.ts         mood definitions
lib/quotes/          Zod schema, loading, error formatting, ids, titles
lib/select/          no-repeat shuffle, quote of the day (pure functions)
lib/media/           TMDB and AniList clients, fallback chain, image loader
lib/storage/         localStorage and sessionStorage stores
lib/dev/             dev-only file writers and guards
scripts/             validate-quotes, collect, migrations
data/                quotes.json, candidates.json, collector state
tests/               Vitest
```

### Data flow

1. `data/quotes.json` is imported as a module and parsed with Zod once (a predictable value, so it is included in the static shell). Errors are formatted as `quotes.json entry #3 (id "...")`: field: problem`, without quote text.
2. `npm run build` runs `scripts/validate-quotes.ts` first (`prebuild`) for a clean failure message.
3. Pages are prerendered with `generateStaticParams`. Unknown slugs and ids call `notFound()` (`dynamicParams` is not available with Cache Components). Pages read `params` inside a `<Suspense>` boundary, as instant-navigation validation requires, with a letterboxed placeholder as the fallback.
4. Media is resolved per title by `getTitleMedia(titleKey)`, a `'use cache'` function with `cacheLife('days')`. On API failure it returns partial data and switches to `cacheLife('minutes')` so it retries soon. Cached functions return values instead of throwing.
5. The fallback chain per quote: pinned `backdropPath`, then the best TMDB backdrop, then AniList banner, then AniList cover, then a gradient in the accent color.

### Client state

- Favorites: localStorage key `intermission:favorites:v1`, an ordered list of quote ids.
- Seen quotes and playback position: sessionStorage key `intermission:mood:<slug>:v1`.
- Both are read with `useSyncExternalStore` and a server snapshot, so hydration matches the prerendered HTML and no state is set in effects.
- Random picks (Another one, Surprise me) happen in event handlers, never during render.

### Mood player

- The server renders an opening quote chosen deterministically (the mood's quote of the day), with its still loaded at `priority`.
- The client keeps `history` and `seen` in sessionStorage. "Another one" picks a random unseen quote from the filtered pool. When none are left, the end card is shown.
- Keyboard: ArrowRight or `n` for next, ArrowLeft or `p` for previous, `s` to save. Swipe left or right with a drag threshold.

### Images

- `next/image` with a custom loader (`lib/media/image-loader.ts`). TMDB URLs are built as `.../t/p/w1280/<file>` for backdrops and `.../t/p/w500/<file>` for posters. The loader reads that size token to know the kind, then swaps in the smallest TMDB size at least as wide as requested. Other URLs pass through unchanged.
- OG (1200x630) and share images (1080x1350, 1080x1920) use `ImageResponse` on the server. The still is fetched with a timeout and embedded as a data URL. If that fails, the gradient is used. Fonts are local Latin `woff` files in `assets/fonts/`.

### Dev tools

- `/dev/add` and `/dev/review` call `notFound()` unless `NODE_ENV` is "development". Their server actions check the same guard and refuse otherwise.
- Writes are atomic (write a temp file, then rename), validated with the Zod schema first, and keep 2-space JSON formatting.
- Screenshots for `/dev/add` are served by a dev-only route handler that only returns files listed in the screenshot folder (no path traversal).

### Collector

- `scripts/collect.ts "<title>" [--anime|--movie|--series] [--page "Wikiquote Page"] [--force] [--max-pages N]`.
- Anime goes to Animechan `GET /v1/quotes?anime=<name>&page=<n>` (5 quotes per page). Request times are stored in `data/collector-state.json`, and the script stops before exceeding 10 requests in a rolling hour.
- Movies and series go to the Wikiquote MediaWiki API (`action=query&list=search`, then `action=parse&prop=wikitext`). The wikitext parser keeps top-level bullets under character sections and strips markup. It uses a descriptive User-Agent and one request at a time.
- Without a type flag, the collector checks AniList for an exact title match to decide.

## Testing

Vitest in a Node environment. Pure modules (schema, shuffle, quote of the day, fallback chain, loader, wikitext parser) are tested directly. API clients take an injectable `fetch`, so tests simulate 500s, timeouts, bad JSON, and 429s.

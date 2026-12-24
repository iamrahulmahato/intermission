# Tasks: Intermission

Each task ends with `npm run lint`, `npm run typecheck`, and `npm test` passing.

## 1. Foundation

- [x] 1.1 Project setup: Next.js 16, TypeScript strict, Tailwind v4, Motion, Zod, Vitest, scripts, `.env.example`, `.gitignore` (screenshots and inspiration folders stay out of git).
- [x] 1.2 Steering file `.kiro/steering/content-rules.md` and this spec.
- [x] 1.3 Quote schema (Zod) with readable, text-free error messages, `scripts/validate-quotes.ts`, and `data/quotes.json` with two placeholder entries.
- [x] 1.4 Moods, site config, title grouping and slugs.
- [x] 1.5 Selection logic: no-repeat shuffle and quote of the day, with tests.
- [x] 1.6 Media: TMDB and AniList clients, backdrop scoring, fallback chain, custom image loader, caching, with tests for the chain and API errors.
- [x] 1.7 Design system: tokens, self-hosted fonts, grain, header, footer with TMDB attribution and the help link.
- [x] 1.8 Home page: hero, mood cards, quote of the day, Surprise me.
- [x] 1.9 Mood page: full-screen player, filter, no-repeat, keyboard and swipe, end card, watch card.
- [x] 1.10 Help and About pages, not-found page.

## 2. Sharing and polish

- [x] 2.1 Quote permalink `/q/[id]` and its Open Graph image.
- [x] 2.2 Share: Web Share API, copy-link fallback, post and story image downloads.
- [x] 2.3 Favorites page and Save button.
- [x] 2.4 Browse by title: `/titles` and `/titles/[slug]`.
- [x] 2.5 Spoiler blur everywhere, including OG and share images.
- [x] 2.6 Motion polish: letterbox, Ken Burns, subtitle reveal, jelly press, stickers, Pop and Fizz, reduced motion.

## 3. Owner tools

- [x] 3.1 `/dev/add`: TMDB title search, moods, still picker, screenshot panel, append with `verified: true`.
- [x] 3.2 Quote collector `npm run collect` (Animechan, Wikiquote), rate limits, dedupe, counts-only output.
- [x] 3.3 `/dev/review`: tag, complete, approve, reject.
- [x] 3.4 README for beginners.
- [x] 3.5 Collector list mode and more sources (show APIs, web-series dataset, Animechan catalogue), OCR for the owner's screenshots, quick review list, "Need perspective" mood.
- [x] 3.6 Mood suggestions spread over all moods (at most two, "Need perspective" as a fallback), plus `scripts/migrations/retag-auto-moods.ts`, which re-sorted quotes approved with the old suggestions and left hand-tagged ones alone.
- [x] 3.7 "A note from Rahul" on the home page and the end card, and the "Made with ♥" credit in the footer.

## Next (owner)

- [ ] Replace the draft notes in `lib/site.ts` (`makerNotes`) with your own words.

- [ ] Add real quotes through `/dev/add`, then remove the two placeholders with `npx tsx scripts/remove-placeholders.ts`.
- [ ] Deploy to Vercel and set `TMDB_READ_TOKEN` (and `SITE_URL` once the domain is known).
- [ ] Run Lighthouse on the deployed site once real stills are in place.

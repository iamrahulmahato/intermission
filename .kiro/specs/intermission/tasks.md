# Tasks: Intermission

Each task ends with `npm run lint`, `npm run typecheck`, and `npm test` passing.

## 1. Foundation

- [ ] 1.1 Project setup: Next.js 16, TypeScript strict, Tailwind v4, Motion, Zod, Vitest, scripts, `.env.example`, `.gitignore` (screenshots and inspiration folders stay out of git).
- [ ] 1.2 Steering file `.kiro/steering/content-rules.md` and this spec.
- [ ] 1.3 Quote schema (Zod) with readable, text-free error messages, `scripts/validate-quotes.ts`, and `data/quotes.json` with two placeholder entries.
- [ ] 1.4 Moods, site config, title grouping and slugs.
- [ ] 1.5 Selection logic: no-repeat shuffle and quote of the day, with tests.
- [ ] 1.6 Media: TMDB and AniList clients, backdrop scoring, fallback chain, custom image loader, caching, with tests for the chain and API errors.
- [ ] 1.7 Design system: tokens, fonts, grain, header, footer with TMDB attribution and the help link.
- [ ] 1.8 Home page: hero, mood cards, quote of the day, Surprise me.
- [ ] 1.9 Mood page: full-screen player, filter, no-repeat, keyboard and swipe, end card, watch card.
- [ ] 1.10 Help and About pages, not-found page.

## 2. Sharing and polish

- [ ] 2.1 Quote permalink `/q/[id]` and its Open Graph image.
- [ ] 2.2 Share: Web Share API, copy-link fallback, post and story image downloads.
- [ ] 2.3 Favorites page and Save button.
- [ ] 2.4 Browse by title: `/titles` and `/titles/[slug]`.
- [ ] 2.5 Spoiler blur everywhere, including OG and share images.
- [ ] 2.6 Motion polish: letterbox, Ken Burns, subtitle reveal, jelly press, stickers, Pop and Fizz, reduced motion.

## 3. Owner tools

- [ ] 3.1 `/dev/add`: TMDB title search, moods, still picker, screenshot panel, append with `verified: true`.
- [ ] 3.2 Quote collector `npm run collect` (Animechan, Wikiquote), rate limits, dedupe, counts-only output.
- [ ] 3.3 `/dev/review`: tag, complete, approve, reject.
- [ ] 3.4 README for beginners.

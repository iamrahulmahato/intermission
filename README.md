# Intermission (幕間)

*Every story has a hard middle. Yours isn't over.*

A small, free website for people having a hard time. Pick what you're going through (heartbreak, feeling low, burnt out…) and get a comforting line from a movie, series or anime, shown like a film subtitle over a still from that title.

No accounts, no ads, no tracking. Saved quotes stay in the visitor's browser.

> The working name was "Second Act". To rename the site, edit `lib/site.ts`. The same file holds your Instagram credit (`maker`) and the notes shown under "A note from Rahul" (`makerNotes`, one per day).

---

## 1. What you need

- [Node.js](https://nodejs.org) 22 or newer (check with `node --version`)
- A free [TMDB](https://www.themoviedb.org) account, for stills and posters
- A code editor, and a terminal (PowerShell, Terminal, etc.)

## 2. Get a TMDB token (5 minutes)

1. Create an account at [themoviedb.org/signup](https://www.themoviedb.org/signup) and confirm your email.
2. Open **Settings → API** ([themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)).
3. Click **Create** (or **Request an API key**), choose **Developer**, accept the terms.
4. Fill in the form. For "Type of use" pick *Personal* or *Website*; the URL can be your future Vercel address.
5. Back on the API page, copy the long **API Read Access Token** (it starts with `eyJ`). You don't need the shorter "API Key".

Keep the token private: it goes in `.env.local`, which git ignores.

## 3. Run it on your computer

```bash
npm install
cp .env.example .env.local      # on Windows PowerShell: Copy-Item .env.example .env.local
```

Open `.env.local` and paste your token after `TMDB_READ_TOKEN=`. Then:

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). Without a token the site still works; it shows soft gradients instead of stills.

## 4. Add a quote

The site starts with two placeholder quotes. Add real ones with the owner tools, which only exist while `npm run dev` is running (they return 404 on the live site):

1. Go to [http://localhost:3000/dev/add](http://localhost:3000/dev/add).
2. On the left, your screenshots from `some-personal-quote-collection/QUOTES` appear one at a time. Click **Search this title** to look the title up on TMDB.
3. Pick the right result. Type, year and the TMDB id fill in. Anime also gets its AniList id.
4. Optionally pin a still you like.
5. Type the quote **exactly** as the subtitle or dub says it, the character, and pick at least one mood.
6. For anime (and non-English films), choose **Official sub** or **Official dub**.
7. Tick **spoiler** if the line gives away a twist. It will stay blurred until tapped.
8. Click **Save quote**. It's appended to `data/quotes.json` with `verified: true`, and you can **Mark done** on the screenshot.

Quotes should leave someone feeling a little lighter. Skip lines that glamorize revenge, self-harm, or giving up. The full rules are in `.kiro/steering/content-rules.md`.

Once you have a few real quotes, remove the two starter placeholders:

```bash
npx tsx scripts/remove-placeholders.ts
```

### Check the file

`npm run validate` checks `data/quotes.json` against the schema. Every build runs it too. If something is wrong, the message names the entry and the problem, for example:

```
data/quotes.json has 1 problem:
  - entry #4 (id "example-movie-2000-example-character-1x2y3z4"): moods needs at least one mood
```

## 5. Get quotes from the APIs

The APIs can't feed the live pages directly: Animechan's free tier allows only 10 requests an hour for the whole site, neither source has moods, and some lines are too dark for someone having a hard night. So the collector fetches them in advance, and you approve them in one place.

```bash
npm run collect -- --list                         # every title in data/collect-list.json
npm run collect -- "Good Will Hunting"            # one movie or series: Wikiquote
npm run collect -- "Naruto" --anime --pages 2     # one anime: Animechan
```

Edit `data/collect-list.json` to choose the titles. Each entry can have `type`, `year`, `page` (exact Wikiquote page), `query` (the name Animechan uses, if it differs), `sources` (`["animechan", "wikiquote"]`) and `exact: false` (only accept "(film)"-style Wikiquote pages). Anime is looked up on both Animechan and Wikiquote.

`--list` also fetches, once, the whole-show sources: the Web Series Quotes collection (34 series), the Lucifer, Stranger Things and Better Call Saul quote APIs, and the Ron Swanson Quotes API (Parks and Recreation).

Animechan's free tier allows 10 requests an hour. Add `--wait` and the collector keeps going, pausing until the next slot opens, until every title is done (leave it running). An Animechan Premium key in `ANIMECHAN_API_KEY` raises the limit to 1,000 an hour.

### Your own screenshots

```bash
npm run ocr                  # reads every screenshot it hasn't read yet
npm run ocr -- --limit 20    # try a few first
```

This reads the text in `some-personal-quote-collection/QUOTES` with Tesseract OCR, on your computer (nothing is uploaded), looks each title up on TMDB from the file name, and saves the lines as candidates. In `/dev/review`, pick **From my screenshots**: each one shows its screenshot next to the text, so you can fix misread words, add who says it, and join a line that runs across two screenshots. Screenshot quotes are never in "Approve all ready".

Options for one title: `--movie`, `--series`, `--anime` (otherwise it guesses with AniList), `--year 1997`, `--page "Exact Wikiquote Page"`, `--query "Animechan name"`, `--pages N` (Animechan pages of 5 quotes), `--force` (fetch a title again).

- Candidates go to `data/candidates.json` with no moods and `verified: false`. The collector only prints counts.
- Animechan's free tier allows **10 requests per hour**; the collector tracks this in `data/collector-state.json` and tells you when the next slot frees up.
- Titles already fetched are skipped, and so are quotes already on the site or rejected before.
- Review them at [http://localhost:3000/dev/review](http://localhost:3000/dev/review). Moods are suggested from the words in each line (at most two; "Need perspective" only when nothing else fits or the line is clearly reflective), and lines that mention things like death or revenge are flagged. Candidates with a mood, a year, a character, no flag and a sensible length are marked **Ready**: **Approve all ready** publishes them in one click (as unverified). Look at the rest one by one: trim long speeches, fix moods, tick "I checked the wording" if you compared it with the film, then **Approve** or **Reject**.
- Wikiquote text is CC BY-SA 4.0. Approved quotes keep a link to their source page, shown on the quote's page.

`data/candidates.json` and `data/collector-state.json` are git-ignored, so unreviewed text never gets published.

## 6. Check everything

```bash
npm run check     # lint + type-check + tests
npm run build     # production build (validates quotes first)
```

## 7. Deploy to Vercel (free)

1. Put the project on GitHub: create an empty repository, then
   ```bash
   git remote add origin https://github.com/<you>/intermission.git
   git push -u origin main
   ```
2. Sign in at [vercel.com](https://vercel.com) with GitHub and click **Add New → Project**. Import the repository.
3. Under **Environment Variables**, add `TMDB_READ_TOKEN` with your token. Optionally add `SITE_URL` (for example `https://intermission.vercel.app`) once you know your domain.
4. Click **Deploy**. Every push to `main` deploys again.

Media is cached for a day, the quote of the day turns over hourly at most, and share images are cached by Vercel's CDN, so the free plan is plenty.

## How it fits together

| Path | What it is |
|---|---|
| `data/quotes.json` | The quotes. Validated with Zod (`lib/quotes/schema.ts`). |
| `lib/moods.ts` | The eleven moods: labels, lines, Japanese labels, colors. |
| `lib/media/` | TMDB and AniList clients, the image fallback chain, the TMDB image loader. |
| `lib/select/` | The no-repeat shuffle and the quote of the day. |
| `app/` | Pages: home, `/mood/[slug]`, `/q/[id]` (with OG and share images), `/titles`, `/favorites`, `/help`, `/about`, and `/dev/*`. |
| `scripts/` | `validate-quotes`, `collect`, `remove-placeholders`, `fetch-fonts`, `check-media` (API smoke test), `debug-wikiquote` (page structure, no text), `init-data`. |
| `.kiro/` | Steering rules and the spec. |

**Fonts** are self-hosted in `assets/fonts/web` (Dela Gothic One, Zen Kaku Gothic New, DotGothic16, SIL Open Font License). The Japanese file only contains the characters the UI uses. If you add new Japanese text, run `npx tsx scripts/fetch-fonts.ts` again.

## Credits

- Stills, posters and taglines: [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Anime art and colors: [AniList](https://anilist.co).
- Candidate quotes: [Wikiquote](https://en.wikiquote.org) (CC BY-SA 4.0) and [Animechan](https://animechan.io).
- All quotes, stills and posters belong to their rights holders.

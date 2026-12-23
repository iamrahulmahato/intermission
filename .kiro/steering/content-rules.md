---
inclusion: always
---

# Content rules

These rules apply to every chat, file, and change in this project (Intermission, working name "Second Act").

## Quote text is never written by the agent

1. Never write real movie, series, or anime quote text yourself. This covers the spec, steering files, data files, tests, code comments, commit messages, and chat, even if you just read the line on a web page, in a screenshot, or in an API response.
2. Use placeholder text instead, for example "Placeholder quote 1" with the title "Example Movie". Tests use made-up quotes only.
3. Never edit or print `data/quotes.json` or `data/candidates.json` yourself: no reading them into chat, no `cat` or `Get-Content`, no logging their contents. If their format has to change, write a migration script in `scripts/` and run it.
4. When you run the collector, or anything else that writes those files, report only counts (for example "saved 12 candidates"), never quote text.
5. Real quotes reach the site only through the owner:
   - `/dev/add` (dev only): the owner types a quote, picks the title from a TMDB search, picks moods, and saves. It is appended with `verified: true`.
   - `/dev/review` (dev only): the owner tags moods and approves or rejects collector candidates. Approving moves a candidate into `data/quotes.json`.

## What a quote must be

6. Real and word-for-word, credited to the character, title, and year. Never invent, merge, or "improve" a quote. If the exact wording is uncertain, leave it out.
7. For anime, use the official English subtitle or dub wording and record which one in `translation` ("sub" or "dub"). Non-English films and series may also set `translation`.
8. Quotes should leave the reader feeling a little lighter. No lines that romanticize self-harm, revenge, or giving up, and no bleak villain speeches.
9. Context lines are spoiler-free. Quotes from big twists get `spoiler: true` and stay blurred until tapped.

## Voice and safety

10. UI text sounds like a friend who loves movies: warm, short, plain. Validate feelings ("It's okay to feel this way"). No toxic positivity, no lecturing, no diagnosing.
11. The site never claims to treat depression or replace professional help. A "Need to talk to someone?" link to `/help` appears in the footer of every page and on the end card.

## Privacy

12. No accounts, no ads, no analytics or tracking scripts. Favorites live only in the browser (localStorage). Seen quotes are tracked in sessionStorage.

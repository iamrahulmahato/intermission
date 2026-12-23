/**
 * Re-checks quotes that came from Animechan: asks Animechan again (page 1 per
 * title) and reports any line it credits to a different anime than the one on
 * the site. Prints titles, counts and quote ids only, never quote text.
 * Uses one Animechan request per title (free tier: 10 per hour).
 *
 *   npx tsx scripts/check-animechan.ts
 */
import { existsSync } from "node:fs";
import { ANIMECHAN_HOURLY_LIMIT, fetchAnimechanPage } from "../lib/collector/sources";
import { rateWindow, updateState } from "../lib/collector/state";
import { DATA_FILES } from "../lib/data-files";
import { readJsonArray } from "../lib/dev/json-files";
import { pickAniListMatch, searchAniList } from "../lib/media/anilist";
import { normalizeForCompare, textFingerprint } from "../lib/quotes/ids";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

type Entry = { id: string; text: string; title: string; year: number; source?: { name?: string } };

async function main() {
  const quotes = (await readJsonArray(DATA_FILES.quotes, "data/quotes.json")) as Entry[];
  const fromAnimechan = quotes.filter((quote) => quote.source?.name === "Animechan");
  const byTitle = new Map<string, Entry[]>();
  for (const quote of fromAnimechan) byTitle.set(quote.title, [...(byTitle.get(quote.title) ?? []), quote]);
  console.log(`${fromAnimechan.length} quotes from Animechan across ${byTitle.size} titles.`);

  let unchecked = 0;
  for (const [title, entries] of byTitle) {
    let allowed = true;
    await updateState((state) => {
      const window = rateWindow(state.animechanRequests, ANIMECHAN_HOURLY_LIMIT, new Date());
      state.animechanRequests = window.recent;
      if (window.remaining === 0) allowed = false;
      else state.animechanRequests.push(new Date().toISOString());
    });
    if (!allowed) {
      unchecked += entries.length;
      console.log(`${title}: not checked yet (Animechan's hourly limit). Run this again later.`);
      continue;
    }

    const anilist = await searchAniList(title);
    const match = anilist.ok ? pickAniListMatch(anilist.data, title, entries[0]?.year ?? null) : null;
    const names = new Set([title, ...(match?.titles ?? [])].map(normalizeForCompare));

    const result = await fetchAnimechanPage(title, 1);
    if (!result.ok) {
      unchecked += entries.length;
      console.log(`${title}: couldn't ask Animechan (${result.reason}).`);
      continue;
    }
    const animeByText = new Map(result.data.map((line) => [textFingerprint(line.text), line.anime]));
    const wrong: string[] = [];
    let confirmed = 0;
    let unknown = 0;
    for (const entry of entries) {
      const anime = animeByText.get(textFingerprint(entry.text));
      if (anime === undefined) unknown++;
      else if (names.has(normalizeForCompare(anime))) confirmed++;
      else wrong.push(`${entry.id} (Animechan says: ${anime})`);
    }
    console.log(
      `${title}: ${confirmed} confirmed, ${wrong.length} from a different anime, ${unknown} not on page 1` +
        (wrong.length ? `\n   check these ids: ${wrong.join(", ")}` : ""),
    );
  }
  if (unchecked) console.log(`\n${unchecked} quotes still to check.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

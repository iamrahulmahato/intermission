/**
 * Quote collector. Fetches candidate quotes for one title into data/candidates.json
 * for review at /dev/review. It prints counts only, never quote text.
 *
 *   npm run collect -- "<title>" [--anime | --movie | --series] [--year 2006]
 *                      [--page "Wikiquote Page Name"] [--pages 2] [--force]
 *
 * Anime comes from Animechan (free tier: 10 requests per hour), movies and
 * series from Wikiquote (CC BY-SA 4.0, credited per quote).
 */
import { existsSync } from "node:fs";
import { buildCandidates, fingerprintsOf, type RawFind } from "../lib/collector/build";
import { parseCandidates } from "../lib/collector/candidate-schema";
import {
  ANIMECHAN_HOURLY_LIMIT,
  fetchAnimechanPage,
  fetchWikiquotePage,
  findWikiquotePage,
} from "../lib/collector/sources";
import { fetchedKey, rateWindow, readState, writeState } from "../lib/collector/state";
import { DATA_FILES } from "../lib/data-files";
import { readJsonArray, writeJsonFile } from "../lib/dev/json-files";
import { describeFailure } from "../lib/media/http";
import { pickAniListMatch, searchAniList } from "../lib/media/anilist";
import type { QuoteSource, QuoteType } from "../lib/quotes/schema";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

type Args = {
  title: string;
  type: QuoteType | null;
  year: number | null;
  page: string | null;
  pages: number;
  force: boolean;
};

function usage(message?: string): never {
  if (message) console.error(`${message}\n`);
  console.error('Usage: npm run collect -- "<title>" [--anime | --movie | --series] [--year 2006] [--page "Wikiquote Page"] [--pages 2] [--force]');
  process.exit(1);
}

function parseArgs(argv: string[]): Args {
  const args: Args = { title: "", type: null, year: null, page: null, pages: 2, force: false };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--anime") args.type = "anime";
    else if (arg === "--movie") args.type = "movie";
    else if (arg === "--series") args.type = "series";
    else if (arg === "--force") args.force = true;
    else if (arg === "--year") args.year = Number(argv[++i]);
    else if (arg === "--page") args.page = argv[++i] ?? null;
    else if (arg === "--pages") args.pages = Number(argv[++i]);
    else if (arg.startsWith("--")) usage(`Unknown option ${arg}`);
    else rest.push(arg);
  }
  args.title = rest.join(" ").trim();
  if (!args.title) usage("Please give a title.");
  if (args.year !== null && !(Number.isInteger(args.year) && args.year > 1880 && args.year < 2100)) usage("--year must be a year like 2006.");
  if (!Number.isInteger(args.pages) || args.pages < 1 || args.pages > 10) usage("--pages must be between 1 and 10.");
  return args;
}

async function detectAnime(title: string, year: number | null) {
  const search = await searchAniList(title);
  if (!search.ok) return null;
  return pickAniListMatch(search.data, title, year);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const state = await readState();
  const quotesRaw = await readJsonArray(DATA_FILES.quotes, "data/quotes.json");
  const candidatesRaw = await readJsonArray(DATA_FILES.candidates, "data/candidates.json");
  const { candidates: existing, invalid } = parseCandidates(candidatesRaw);
  if (invalid > 0) {
    console.error(`data/candidates.json has ${invalid} entries that don't match the format. Fix or remove them first.`);
    process.exit(1);
  }

  const anilist = args.type === null || args.type === "anime" ? await detectAnime(args.title, args.year) : null;
  const type: QuoteType = args.type ?? (anilist ? "anime" : "movie");
  const sourceName = type === "anime" ? "animechan" : "wikiquote";
  const key = fetchedKey(sourceName, args.title);

  const previous = state.fetched[key];
  if (previous && !args.force) {
    console.log(`Already fetched "${args.title}" from ${previous.source} on ${previous.at.slice(0, 10)} (saved ${previous.saved}). Use --force to fetch again.`);
    return;
  }

  const finds: RawFind[] = [];
  let year = args.year ?? anilist?.year ?? null;
  let source: QuoteSource;

  if (type === "anime") {
    source = { name: "Animechan", url: null, license: null };
    const now = new Date();
    const window = rateWindow(state.animechanRequests, ANIMECHAN_HOURLY_LIMIT, now);
    if (window.remaining === 0) {
      console.log(`Animechan's free tier allows ${ANIMECHAN_HOURLY_LIMIT} requests per hour. The next one frees up at ${window.nextFreeAt.toLocaleTimeString()}.`);
      return;
    }
    const pages = Math.min(args.pages, window.remaining);
    state.animechanRequests = window.recent;
    for (let page = 1; page <= pages; page++) {
      state.animechanRequests.push(new Date().toISOString());
      await writeState(state);
      const result = await fetchAnimechanPage(args.title, page);
      if (!result.ok) {
        console.log(`Animechan stopped at page ${page}: ${describeFailure(result)}.`);
        break;
      }
      finds.push(...result.data.map(({ text, character }) => ({ text, character })));
      if (result.data.length < 5) break;
    }
    if (pages < args.pages) console.log(`Fetched ${pages} page(s) to stay under the hourly limit.`);
  } else {
    let pageTitle = args.page;
    if (!pageTitle) {
      const search = await findWikiquotePage(args.title);
      if (!search.ok) {
        console.log(`Wikiquote search didn't answer (${describeFailure(search)}). Try again in a few minutes.`);
        return;
      }
      pageTitle = search.data;
    }
    if (!pageTitle) {
      console.log(`No Wikiquote page found for "${args.title}". Try --page "Exact Page Name".`);
      return;
    }
    const page = await fetchWikiquotePage(pageTitle);
    if (!page.ok) {
      console.log(`Couldn't read the Wikiquote page "${pageTitle}": ${describeFailure(page)}.`);
      return;
    }
    year ??= page.data.year;
    source = { name: "Wikiquote", url: page.data.url, license: "CC BY-SA 4.0" };
    finds.push(...page.data.quotes.map(({ text, character }) => ({ text, character })));
  }

  const known = new Set([
    ...fingerprintsOf(quotesRaw.filter((q): q is { text: string } => typeof (q as { text?: unknown })?.text === "string")),
    ...fingerprintsOf(existing),
    ...state.rejected,
  ]);
  const { candidates, duplicates } = buildCandidates({
    finds,
    title: args.title,
    year,
    type,
    anilistId: anilist?.id ?? null,
    source,
    known,
    now: new Date(),
  });

  if (finds.length === 0) {
    console.log(`Found no quotes for "${args.title}" on ${source.name}, so nothing was saved. The title wasn't marked as fetched.`);
    return;
  }

  await writeJsonFile(DATA_FILES.candidates, [...existing, ...candidates]);
  state.fetched[key] = { title: args.title, source: source.name, at: new Date().toISOString(), saved: candidates.length };
  await writeState(state);

  console.log(
    `Saved ${candidates.length} new candidate${candidates.length === 1 ? "" : "s"} for "${args.title}" from ${source.name}` +
      (duplicates ? ` (${duplicates} already known, skipped)` : "") +
      `. ${existing.length + candidates.length} waiting for review at http://localhost:3000/dev/review`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`The collector stopped: ${message}`);
  process.exit(1);
});

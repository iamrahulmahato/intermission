import { DATA_FILES } from "@/lib/data-files";
import { readJsonArray, writeJsonFile } from "@/lib/dev/json-files";
import { pickAniListMatch, searchAniList } from "@/lib/media/anilist";
import { describeFailure } from "@/lib/media/http";
import type { QuoteSource } from "@/lib/quotes/schema";
import type { QuoteType } from "@/lib/quotes/types";
import { buildCandidates, fingerprintsOf, type RawFind } from "./build";
import { parseCandidates } from "./candidate-schema";
import { ANIMECHAN_HOURLY_LIMIT, fetchAnimechanPage, fetchWikiquotePage, findWikiquotePage } from "./sources";
import { fetchedKey, rateWindow, readState, writeState } from "./state";

export type CollectOptions = {
  title: string;
  type: QuoteType | null;
  year: number | null;
  /** Exact Wikiquote page name, when the search would pick the wrong page. */
  page: string | null;
  /** Name to ask Animechan for, when it differs from the display title. */
  query: string | null;
  pages: number;
  force: boolean;
};

export type CollectStatus = "saved" | "skipped" | "rate-limited" | "not-found" | "empty" | "failed";

export type CollectOutcome = { title: string; status: CollectStatus; saved: number; duplicates: number; message: string };

/** Fetches candidates for one title and appends them to data/candidates.json. Reports counts only. */
export async function collectTitle(options: CollectOptions): Promise<CollectOutcome> {
  const { title } = options;
  const outcome = (status: CollectStatus, message: string, saved = 0, duplicates = 0): CollectOutcome => ({
    title,
    status,
    saved,
    duplicates,
    message,
  });

  const state = await readState();
  const quotesRaw = await readJsonArray(DATA_FILES.quotes, "data/quotes.json");
  const { candidates: existing, invalid } = parseCandidates(await readJsonArray(DATA_FILES.candidates, "data/candidates.json"));
  if (invalid > 0) {
    return outcome("failed", `data/candidates.json has ${invalid} entries that don't match the format.`);
  }

  const anilistSearch = options.type === null || options.type === "anime" ? await searchAniList(options.query ?? title) : null;
  const anilist = anilistSearch?.ok ? pickAniListMatch(anilistSearch.data, options.query ?? title, options.year) : null;
  const type: QuoteType = options.type ?? (anilist ? "anime" : "movie");
  const sourceName = type === "anime" ? "animechan" : "wikiquote";
  const key = fetchedKey(sourceName, title);

  const previous = state.fetched[key];
  if (previous && !options.force) {
    return outcome("skipped", `already fetched on ${previous.at.slice(0, 10)} (saved ${previous.saved})`);
  }

  const finds: RawFind[] = [];
  let year = options.year ?? anilist?.year ?? null;
  let source: QuoteSource;

  if (type === "anime") {
    source = { name: "Animechan", url: null, license: null };
    const window = rateWindow(state.animechanRequests, ANIMECHAN_HOURLY_LIMIT, new Date());
    if (window.remaining === 0) {
      return outcome("rate-limited", `Animechan's hourly limit is used up; next slot at ${window.nextFreeAt.toLocaleTimeString()}`);
    }
    state.animechanRequests = window.recent;
    const pages = Math.min(options.pages, window.remaining);
    for (let page = 1; page <= pages; page++) {
      state.animechanRequests.push(new Date().toISOString());
      await writeState(state);
      const result = await fetchAnimechanPage(options.query ?? title, page);
      if (!result.ok) {
        if (page > 1) break;
        if (result.reason === "not-found") {
          // Remember it, so later runs don't spend the hourly budget on it again.
          state.fetched[key] = { title, source: "Animechan", at: new Date().toISOString(), saved: 0 };
          await writeState(state);
          return outcome("not-found", 'not on Animechan under this name; add a "query" with another name and use --force');
        }
        return outcome(result.reason === "rate-limited" ? "rate-limited" : "failed", `Animechan: ${describeFailure(result)}`);
      }
      finds.push(...result.data.map(({ text, character }) => ({ text, character })));
      if (result.data.length < 5) break;
    }
  } else {
    let pageTitle = options.page;
    if (!pageTitle) {
      const search = await findWikiquotePage(title);
      if (!search.ok) return outcome("failed", `Wikiquote search didn't answer (${describeFailure(search)})`);
      pageTitle = search.data;
    }
    if (!pageTitle) return outcome("not-found", "no Wikiquote page found; add a \"page\" to pick one");
    const page = await fetchWikiquotePage(pageTitle);
    if (!page.ok) return outcome("not-found", `couldn't read the Wikiquote page (${describeFailure(page)})`);
    year ??= page.data.year;
    source = { name: "Wikiquote", url: page.data.url, license: "CC BY-SA 4.0" };
    finds.push(...page.data.quotes.map(({ text, character }) => ({ text, character })));
  }

  if (finds.length === 0) {
    state.fetched[key] = { title, source: source.name, at: new Date().toISOString(), saved: 0 };
    await writeState(state);
    return outcome("empty", `no single-speaker quotes on ${source.name} (use --force to try again)`);
  }

  const known = new Set([
    ...fingerprintsOf(quotesRaw.filter((q): q is { text: string } => typeof (q as { text?: unknown })?.text === "string")),
    ...fingerprintsOf(existing),
    ...state.rejected,
  ]);
  const { candidates, duplicates } = buildCandidates({
    finds,
    title,
    year,
    type,
    anilistId: anilist?.id ?? null,
    source,
    known,
    now: new Date(),
  });

  await writeJsonFile(DATA_FILES.candidates, [...existing, ...candidates]);
  state.fetched[key] = { title, source: source.name, at: new Date().toISOString(), saved: candidates.length };
  await writeState(state);

  return outcome("saved", `from ${source.name}`, candidates.length, duplicates);
}

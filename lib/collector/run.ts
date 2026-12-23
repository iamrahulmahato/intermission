import { DATA_FILES } from "@/lib/data-files";
import { readJsonArray, withFileLock, writeJsonFile } from "@/lib/dev/json-files";
import { pickAniListMatch, searchAniList } from "@/lib/media/anilist";
import { describeFailure } from "@/lib/media/http";
import { normalizeForCompare } from "@/lib/quotes/ids";
import type { QuoteSource } from "@/lib/quotes/schema";
import type { QuoteType } from "@/lib/quotes/types";
import { buildCandidates, fingerprintsOf, type RawFind } from "./build";
import { parseCandidates } from "./candidate-schema";
import { ANIMECHAN_HOURLY_LIMIT, fetchAnimechanPage, fetchWikiquotePage, findWikiquotePage } from "./sources";
import { fetchedKey, rateWindow, readState, updateState, writeState } from "./state";

export type CollectSource = "animechan" | "wikiquote";

export type CollectOptions = {
  title: string;
  type: QuoteType | null;
  year: number | null;
  /** Exact Wikiquote page name, when the search would pick the wrong page. */
  page: string | null;
  /** Name to ask Animechan for, when it differs from the display title. */
  query: string | null;
  /** Where to look. Defaults to Animechan for anime and Wikiquote for the rest. */
  source: CollectSource | null;
  /** Set false when the bare title is also a book or something else on Wikiquote. */
  allowExactPage?: boolean;
  /** Fetch again from Wikiquote when the last attempt saved nothing. */
  retryEmpty?: boolean;
  pages: number;
  force: boolean;
};

export type CollectStatus = "saved" | "skipped" | "rate-limited" | "not-found" | "empty" | "failed";

export type CollectOutcome = {
  title: string;
  status: CollectStatus;
  saved: number;
  duplicates: number;
  /** Animechan lines that turned out to belong to a different anime. */
  otherAnime: number;
  message: string;
};

function markFetched(key: string, title: string, source: string, saved: number) {
  return updateState((state) => {
    state.fetched[key] = { title, source, at: new Date().toISOString(), saved };
  });
}

/**
 * Fetches candidates for one title and appends them to data/candidates.json.
 * Network calls happen first, without the lock; the merge into the file
 * happens under the shared data lock, so approvals in /dev/review are never
 * overwritten. Reports counts only.
 */
export async function collectTitle(options: CollectOptions): Promise<CollectOutcome> {
  const { title } = options;
  const outcome = (status: CollectStatus, message: string, saved = 0, duplicates = 0, otherAnime = 0): CollectOutcome => ({
    title,
    status,
    saved,
    duplicates,
    otherAnime,
    message,
  });

  const snapshot = await readState();
  const anilistSearch = options.type === null || options.type === "anime" ? await searchAniList(options.query ?? title) : null;
  const anilist = anilistSearch?.ok ? pickAniListMatch(anilistSearch.data, options.query ?? title, options.year) : null;
  const type: QuoteType = options.type ?? (anilist ? "anime" : "movie");
  const sourceName: CollectSource = options.source ?? (type === "anime" ? "animechan" : "wikiquote");
  const key = fetchedKey(sourceName, title);

  const previous = snapshot.fetched[key];
  // Wikiquote has no hourly budget, so titles that came back empty can be retried cheaply.
  const retry = options.retryEmpty === true && sourceName === "wikiquote" && previous?.saved === 0;
  if (previous && !options.force && !retry) {
    return outcome("skipped", `already fetched on ${previous.at.slice(0, 10)} (saved ${previous.saved})`);
  }

  const finds: RawFind[] = [];
  let otherAnime = 0;
  let year = options.year ?? anilist?.year ?? null;
  let source: QuoteSource;

  if (sourceName === "animechan") {
    source = { name: "Animechan", url: null, license: null };
    if (rateWindow(snapshot.animechanRequests, ANIMECHAN_HOURLY_LIMIT, new Date()).remaining === 0) {
      const { nextFreeAt } = rateWindow(snapshot.animechanRequests, ANIMECHAN_HOURLY_LIMIT, new Date());
      return outcome("rate-limited", `Animechan's hourly limit is used up; next slot at ${nextFreeAt.toLocaleTimeString()}`);
    }
    // The names this anime goes by, so lines from other anime can be told apart.
    const names = new Set([title, options.query ?? "", ...(anilist?.titles ?? [])].filter(Boolean).map(normalizeForCompare));

    for (let page = 1; page <= options.pages; page++) {
      let allowed = true;
      await updateState((state) => {
        const window = rateWindow(state.animechanRequests, ANIMECHAN_HOURLY_LIMIT, new Date());
        state.animechanRequests = window.recent;
        if (window.remaining === 0) allowed = false;
        else state.animechanRequests.push(new Date().toISOString());
      });
      if (!allowed) break;

      const result = await fetchAnimechanPage(options.query ?? title, page);
      if (!result.ok) {
        if (page > 1) break;
        if (result.reason === "not-found") {
          // Remember it, so later runs don't spend the hourly budget on it again.
          await markFetched(key, title, "Animechan", 0);
          return outcome("not-found", 'not on Animechan under this name; add a "query" with another name and use --force');
        }
        return outcome(result.reason === "rate-limited" ? "rate-limited" : "failed", `Animechan: ${describeFailure(result)}`);
      }
      for (const quote of result.data) {
        // Animechan answers with its closest match, which can be a different anime.
        if (quote.anime && !names.has(normalizeForCompare(quote.anime))) {
          otherAnime++;
          continue;
        }
        finds.push({ text: quote.text, character: quote.character });
      }
      if (result.data.length < 5) break;
    }
  } else {
    let pageTitle = options.page;
    if (!pageTitle) {
      const search = await findWikiquotePage(title, {}, {
        year: options.year ?? anilist?.year ?? null,
        type,
        alternates: type === "anime" ? (anilist?.titles ?? []) : [],
        ...(options.allowExactPage === undefined ? {} : { allowExact: options.allowExactPage }),
      });
      if (!search.ok) return outcome("failed", `Wikiquote search didn't answer (${describeFailure(search)})`);
      pageTitle = search.data;
      if (!pageTitle) {
        await markFetched(key, title, "Wikiquote", 0);
        return outcome("not-found", 'no Wikiquote page found; add a "page" to pick one');
      }
    }
    const page = await fetchWikiquotePage(pageTitle);
    if (!page.ok) return outcome("not-found", `couldn't read the Wikiquote page (${describeFailure(page)})`);
    year ??= page.data.year;
    source = { name: "Wikiquote", url: page.data.url, license: "CC BY-SA 4.0" };
    finds.push(...page.data.quotes.map(({ text, character }) => ({ text, character })));
  }

  if (finds.length === 0) {
    await markFetched(key, title, source.name, 0);
    const note = otherAnime ? ` (Animechan sent ${otherAnime} lines from other anime, skipped)` : "";
    return outcome("empty", `no usable quotes on ${source.name}${note} (use --force to try again)`, 0, 0, otherAnime);
  }

  return withFileLock(async () => {
    const quotesRaw = await readJsonArray(DATA_FILES.quotes, "data/quotes.json");
    const { candidates: existing, invalid } = parseCandidates(await readJsonArray(DATA_FILES.candidates, "data/candidates.json"));
    if (invalid > 0) return outcome("failed", `data/candidates.json has ${invalid} entries that don't match the format.`);

    const state = await readState();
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
    const note = otherAnime ? `, ${otherAnime} from other anime skipped` : "";
    return outcome("saved", `from ${source.name}${note}`, candidates.length, duplicates, otherAnime);
  });
}

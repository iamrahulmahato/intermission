import { z } from "zod";
import { fail, requestJson, type ApiResult, type RequestOptions } from "@/lib/media/http";
import { normalizeForCompare } from "@/lib/quotes/ids";
import type { QuoteType } from "@/lib/quotes/types";
import { guessYear, parseWikiquotePage, type WikiQuote } from "./wikitext";

export const ANIMECHAN_BASE = "https://api.animechan.io/v1";
/** Animechan's free tier: 10 requests per hour per IP. */
export const ANIMECHAN_HOURLY_LIMIT = 10;
/** With an Animechan Premium key (ANIMECHAN_API_KEY), the limit is 1,000 per hour. */
export const ANIMECHAN_PREMIUM_HOURLY_LIMIT = 1000;

function animechanKey(): string | undefined {
  return process.env.ANIMECHAN_API_KEY?.trim() || undefined;
}

export function animechanHourlyLimit(): number {
  return animechanKey() ? ANIMECHAN_PREMIUM_HOURLY_LIMIT : ANIMECHAN_HOURLY_LIMIT;
}
const WIKIQUOTE_API = "https://en.wikiquote.org/w/api.php";

export function userAgent(): string {
  const contact = process.env.COLLECTOR_CONTACT?.trim() || "no contact set";
  return `IntermissionQuoteCollector/1.0 (personal, non-commercial; ${contact})`;
}

const AnimechanQuote = z.object({
  content: z.string(),
  anime: z.object({ name: z.string() }).catch({ name: "" }),
  character: z.object({ name: z.string() }).catch({ name: "" }),
});

const AnimechanResponse = z.object({
  data: z.union([z.array(z.unknown()), z.unknown()]),
});

export type AnimeQuote = { text: string; character: string; anime: string };

/** One page (5 quotes) of an anime's quotes from Animechan. */
export async function fetchAnimechanPage(
  anime: string,
  page: number,
  options: RequestOptions = {},
): Promise<ApiResult<AnimeQuote[]>> {
  const url = new URL(`${ANIMECHAN_BASE}/quotes`);
  url.searchParams.set("anime", anime);
  url.searchParams.set("page", String(page));
  const key = animechanKey();
  const headers: Record<string, string> = { accept: "application/json", "user-agent": userAgent() };
  if (key) headers.Authorization = `Bearer ${key}`;
  const result = await requestJson(url, { headers }, options);
  if (!result.ok) return result;

  const parsed = AnimechanResponse.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  const items = Array.isArray(parsed.data.data) ? parsed.data.data : [parsed.data.data];
  const quotes = items.flatMap((item) => {
    const quote = AnimechanQuote.safeParse(item);
    return quote.success
      ? [{ text: quote.data.content.trim(), character: quote.data.character.name.trim(), anime: quote.data.anime.name.trim() }]
      : [];
  });
  return { ok: true, data: quotes };
}

const SearchResponse = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string() })) }),
});

const MediaWikiError = z.object({ error: z.object({ code: z.string() }) });

/**
 * MediaWiki reports busy servers and replication lag as a 200 with an `error`
 * body. Those are worth one polite retry; anything else is returned as is.
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let lastWikiRequest = 0;
const ATTEMPTS = 3;

async function requestMediaWiki(url: URL, options: RequestOptions): Promise<ApiResult<unknown>> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    // Wikimedia asks for one request at a time; keep a gap between them.
    const wait = lastWikiRequest + 2500 - Date.now();
    if (wait > 0) await sleep(wait);
    lastWikiRequest = Date.now();

    const result = await requestJson(url, { headers: { "user-agent": userAgent() } }, options);
    if (!result.ok && result.reason === "rate-limited" && attempt < ATTEMPTS - 1) {
      await sleep(Math.min(45, result.retryAfterSeconds ?? 20) * 1000);
      continue;
    }
    if (!result.ok) return result;
    const error = MediaWikiError.safeParse(result.data);
    if (!error.success) return result;
    const code = error.data.error.code;
    const transient = code === "maxlag" || code.includes("too-busy") || code === "ratelimited";
    if (!transient) return code === "missingtitle" ? fail("not-found") : fail("bad-response");
    if (attempt < ATTEMPTS - 1) await sleep(8000);
  }
  return fail("rate-limited");
}

const ParseResponse = z.object({
  parse: z.object({ title: z.string(), wikitext: z.string() }),
});

export type WikiquotePage = { title: string; url: string; year: number | null; quotes: WikiQuote[] };

/**
 * Picks the Wikiquote page for a title from search results, strictly: the exact
 * title, or the title with a disambiguation like "(2004 film)" or "(TV series)".
 * Films and series prefer the disambiguated page, so "Norwegian Wood (film)"
 * wins over the novel. Anything else is rejected rather than risk crediting
 * quotes to the wrong title.
 */
export type PageHint = {
  year?: number | null;
  type?: QuoteType | null;
  allowExact?: boolean;
  /** Other names for the same title, e.g. AniList's romaji and English titles for an anime. */
  alternates?: readonly string[];
};

export function pickWikiquotePage(results: readonly string[], title: string, hint: PageHint = {}): string | null {
  const names = [title, ...(hint.alternates ?? [])];
  for (const name of names) {
    const match = pickForName(results, name, hint);
    if (match) return match;
  }
  return null;
}

function pickForName(results: readonly string[], title: string, hint: PageHint): string | null {
  const wanted = normalizeForCompare(title);
  if (!wanted) return null;
  const year = hint.year ? String(hint.year) : null;
  // A one-word film or series title ("Luca", "Reacher") is too ambiguous on its own,
  // and a film based on a book shares the book's page name: require "(film)" etc.
  const oneWord = wanted.split(" ").filter(Boolean).length <= 1;
  const allowExact = hint.allowExact ?? !(oneWord && (hint.type === "movie" || hint.type === "series"));
  const film = [year && `${year} film`, "film"];
  const series = [year && `${year} tv series`, "tv series", "series", "animated series", "miniseries"];
  const anime = ["anime", "tv series", "film", year && `${year} film`, "manga"];
  const suffixes =
    hint.type === "movie" ? [...film, ""] : hint.type === "series" ? [...series, ""] : hint.type === "anime" ? ["", ...anime] : ["", ...film, ...series];

  const normalized = results.map((result) => ({ result, key: normalizeForCompare(result) }));
  for (const suffix of suffixes) {
    if (suffix === null || suffix === undefined) continue;
    if (suffix === "" && !allowExact) continue;
    const target = suffix ? `${wanted} ${suffix}` : wanted;
    const match = normalized.find((entry) => entry.key === target);
    if (match) return match.result;
  }
  return null;
}

/** Finds the Wikiquote page for a title, using the strict matching above. */
export async function findWikiquotePage(
  title: string,
  options: RequestOptions = {},
  hint: PageHint = {},
): Promise<ApiResult<string | null>> {
  const url = new URL(WIKIQUOTE_API);
  url.searchParams.set("action", "query");
  url.searchParams.set("list", "search");
  url.searchParams.set("srsearch", title);
  url.searchParams.set("srlimit", "15");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("maxlag", "5");
  const result = await requestMediaWiki(url, options);
  if (!result.ok) return result;
  const parsed = SearchResponse.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  return { ok: true, data: pickWikiquotePage(parsed.data.query.search.map((item) => item.title), title, hint) };
}

export function wikiquoteUrl(pageTitle: string): string {
  return `https://en.wikiquote.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, "_"))}`;
}

export async function fetchWikiquotePage(pageTitle: string, options: RequestOptions = {}): Promise<ApiResult<WikiquotePage>> {
  const url = new URL(WIKIQUOTE_API);
  url.searchParams.set("action", "parse");
  url.searchParams.set("page", pageTitle);
  url.searchParams.set("prop", "wikitext");
  url.searchParams.set("redirects", "1");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("maxlag", "5");
  const result = await requestMediaWiki(url, options);
  if (!result.ok) return result;
  const parsed = ParseResponse.safeParse(result.data);
  if (!parsed.success) return fail("not-found");
  const { title, wikitext } = parsed.data.parse;
  return {
    ok: true,
    data: { title, url: wikiquoteUrl(title), year: guessYear(wikitext), quotes: parseWikiquotePage(wikitext) },
  };
}

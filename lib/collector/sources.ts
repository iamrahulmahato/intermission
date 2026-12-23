import { z } from "zod";
import { fail, requestJson, type ApiResult, type RequestOptions } from "@/lib/media/http";
import { normalizeForCompare } from "@/lib/quotes/ids";
import { guessYear, parseWikiquotePage, type WikiQuote } from "./wikitext";

export const ANIMECHAN_BASE = "https://api.animechan.io/v1";
/** Animechan's free tier: 10 requests per hour per IP. */
export const ANIMECHAN_HOURLY_LIMIT = 10;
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
  const result = await requestJson(url, { headers: { accept: "application/json", "user-agent": userAgent() } }, options);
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

async function requestMediaWiki(url: URL, options: RequestOptions): Promise<ApiResult<unknown>> {
  for (let attempt = 0; attempt < 2; attempt++) {
    // Wikimedia asks for one request at a time; keep at least 1.5 s between them.
    const wait = lastWikiRequest + 1500 - Date.now();
    if (wait > 0) await sleep(wait);
    lastWikiRequest = Date.now();

    const result = await requestJson(url, { headers: { "user-agent": userAgent() } }, options);
    if (!result.ok && result.reason === "rate-limited" && attempt === 0) {
      await sleep(Math.min(30, result.retryAfterSeconds ?? 10) * 1000);
      continue;
    }
    if (!result.ok) return result;
    const error = MediaWikiError.safeParse(result.data);
    if (!error.success) return result;
    const code = error.data.error.code;
    const transient = code === "maxlag" || code.includes("too-busy") || code === "ratelimited";
    if (!transient) return code === "missingtitle" ? fail("not-found") : fail("bad-response");
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  return fail("rate-limited");
}

const ParseResponse = z.object({
  parse: z.object({ title: z.string(), wikitext: z.string() }),
});

export type WikiquotePage = { title: string; url: string; year: number | null; quotes: WikiQuote[] };

/** Finds the best Wikiquote page for a film or series title: the first result that starts with the title. */
export async function findWikiquotePage(title: string, options: RequestOptions = {}): Promise<ApiResult<string | null>> {
  const url = new URL(WIKIQUOTE_API);
  url.searchParams.set("action", "query");
  url.searchParams.set("list", "search");
  url.searchParams.set("srsearch", title);
  url.searchParams.set("srlimit", "8");
  url.searchParams.set("format", "json");
  url.searchParams.set("formatversion", "2");
  url.searchParams.set("maxlag", "5");
  const result = await requestMediaWiki(url, options);
  if (!result.ok) return result;
  const parsed = SearchResponse.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  const wanted = normalizeForCompare(title);
  const match = parsed.data.query.search.find((item) => normalizeForCompare(item.title).startsWith(wanted));
  return { ok: true, data: match?.title ?? null };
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

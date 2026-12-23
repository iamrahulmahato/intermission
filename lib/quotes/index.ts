import "server-only";
import rawQuotes from "@/data/quotes.json";
import type { MoodSlug } from "@/lib/moods";
import { parseQuotesFile } from "./parse";
import type { Quote } from "./schema";
import { groupTitles, titleSlugFor, type TitleRef } from "./titles";

/**
 * Parsed once when the module loads. An invalid file throws a QuotesFileError,
 * which fails the build with a message naming each entry and problem.
 */
export const allQuotes: readonly Quote[] = parseQuotesFile(rawQuotes);

export const allTitles: readonly TitleRef[] = groupTitles(allQuotes);

const quotesById = new Map(allQuotes.map((quote) => [quote.id, quote]));
const titlesBySlug = new Map(allTitles.map((title) => [title.slug, title]));

export function getQuote(id: string): Quote | undefined {
  return quotesById.get(id);
}

export function getQuotesForMood(slug: MoodSlug): Quote[] {
  return allQuotes.filter((quote) => quote.moods.includes(slug));
}

export function getTitle(slug: string): TitleRef | undefined {
  return titlesBySlug.get(slug);
}

export function getTitleForQuote(quote: Quote): TitleRef {
  const title = titlesBySlug.get(titleSlugFor(quote));
  if (!title) throw new Error(`No title group for quote "${quote.id}"`);
  return title;
}

export function getQuotesForTitle(slug: string): Quote[] {
  const title = titlesBySlug.get(slug);
  if (!title) return [];
  return title.quoteIds.flatMap((id) => quotesById.get(id) ?? []);
}

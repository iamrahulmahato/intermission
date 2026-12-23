import { titleSlug } from "./ids";
import type { Quote, QuoteType, TmdbRef } from "./schema";

/** One movie, series, or anime, with every quote that belongs to it. */
export type TitleRef = {
  slug: string;
  title: string;
  year: number;
  type: QuoteType;
  tmdb: TmdbRef | null;
  anilistId: number | null;
  quoteIds: string[];
};

export function titleSlugFor(quote: Pick<Quote, "title" | "year">): string {
  return titleSlug(quote.title, quote.year);
}

/**
 * Groups quotes by title and year. Ids found on any quote of a title are
 * shared, so media is fetched once per title rather than once per quote.
 */
export function groupTitles(quotes: readonly Quote[]): TitleRef[] {
  const bySlug = new Map<string, TitleRef>();

  for (const quote of quotes) {
    const slug = titleSlugFor(quote);
    const existing = bySlug.get(slug);
    if (existing) {
      existing.quoteIds.push(quote.id);
      existing.tmdb ??= quote.tmdb;
      existing.anilistId ??= quote.anilistId;
    } else {
      bySlug.set(slug, {
        slug,
        title: quote.title,
        year: quote.year,
        type: quote.type,
        tmdb: quote.tmdb,
        anilistId: quote.anilistId,
        quoteIds: [quote.id],
      });
    }
  }

  return [...bySlug.values()].sort(
    (a, b) => a.title.localeCompare(b.title, "en") || a.year - b.year,
  );
}

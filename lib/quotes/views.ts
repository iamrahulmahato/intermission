import "server-only";
import { cacheLife } from "next/cache";
import { getTitleMedia } from "@/lib/media/get-title-media";
import {
  chooseAccent,
  chooseInfoLink,
  choosePoster,
  chooseStill,
  type Poster,
  type Still,
  type TitleMedia,
} from "@/lib/media/resolve";
import type { MoodSlug } from "@/lib/moods";
import { allQuotes, allTitles, getTitleForQuote } from "./index";
import type { Quote, QuoteSource, QuoteType } from "./schema";
import type { TitleRef } from "./titles";

/** Everything a page needs to show one quote. Serializable, so it can go to client components. */
export type QuoteView = {
  id: string;
  text: string;
  character: string;
  title: string;
  year: number;
  type: QuoteType;
  moods: MoodSlug[];
  context: string;
  spoiler: boolean;
  verified: boolean;
  translation: "sub" | "dub" | null;
  source: QuoteSource | null;
  titleSlug: string;
  still: Still;
  accent: string;
  poster: Poster;
  tagline: string | null;
  infoLink: { href: string; label: string } | null;
};

export type TitleView = TitleRef & {
  poster: Poster;
  still: Still;
  accent: string;
  tagline: string | null;
  infoLink: { href: string; label: string } | null;
};

function mediaRef(title: TitleRef) {
  const { title: name, year, type, tmdb, anilistId } = title;
  return { title: name, year, type, tmdb, anilistId };
}

/** Fetches media once per title (cached for a day), however many quotes share it. */
async function mediaForTitles(titles: readonly TitleRef[]): Promise<Map<string, TitleMedia>> {
  const unique = [...new Map(titles.map((title) => [title.slug, title])).values()];
  const entries = await Promise.all(
    unique.map(async (title) => [title.slug, await getTitleMedia(mediaRef(title))] as const),
  );
  return new Map(entries);
}

export function toQuoteView(quote: Quote, title: TitleRef, media: TitleMedia | null): QuoteView {
  return {
    id: quote.id,
    text: quote.text,
    character: quote.character,
    title: quote.title,
    year: quote.year,
    type: quote.type,
    moods: quote.moods,
    context: quote.context,
    spoiler: quote.spoiler,
    verified: quote.verified,
    translation: quote.translation,
    source: quote.source ?? null,
    titleSlug: title.slug,
    still: chooseStill(quote, media),
    accent: chooseAccent(quote.type, media),
    poster: choosePoster(media),
    tagline: media?.tmdb?.tagline ?? null,
    infoLink: chooseInfoLink(media),
  };
}

export async function getQuoteViews(quotes: readonly Quote[]): Promise<QuoteView[]> {
  const titles = quotes.map(getTitleForQuote);
  const media = await mediaForTitles(titles);
  return quotes.map((quote, i) => {
    const title = titles[i]!;
    return toQuoteView(quote, title, media.get(title.slug) ?? null);
  });
}

export async function getQuoteView(quote: Quote): Promise<QuoteView> {
  const [view] = await getQuoteViews([quote]);
  return view!;
}

/** Every quote with its media, for pages that filter on the client (favorites). */
export async function getAllQuoteViews(): Promise<QuoteView[]> {
  "use cache";
  cacheLife("hours");
  return getQuoteViews(allQuotes);
}

export async function getAllTitleViews(): Promise<TitleView[]> {
  "use cache";
  cacheLife("hours");
  return getTitleViews(allTitles);
}

export async function getTitleViews(titles: readonly TitleRef[]): Promise<TitleView[]> {
  const media = await mediaForTitles(titles);
  return titles.map((title) => {
    const titleMedia = media.get(title.slug) ?? null;
    return {
      ...title,
      poster: choosePoster(titleMedia),
      still: chooseStill({ id: title.slug, backdropPath: null }, titleMedia),
      accent: chooseAccent(title.type, titleMedia),
      tagline: titleMedia?.tmdb?.tagline ?? null,
      infoLink: chooseInfoLink(titleMedia),
    };
  });
}

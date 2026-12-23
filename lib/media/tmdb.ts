import { z } from "zod";
import { normalizeForCompare } from "@/lib/quotes/ids";
import type { TmdbRef } from "@/lib/quotes/schema";
import { fail, requestJson, type ApiResult, type RequestOptions } from "./http";

const API = "https://api.themoviedb.org/3";

/** Keeps the valid items of an array and drops the rest, instead of failing the whole response. */
function lenientArray<T extends z.ZodType>(item: T) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((values) =>
      values.flatMap((value) => {
        const parsed = item.safeParse(value);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );
}

const optionalString = z.string().nullish().catch(null);

const ImageSchema = z.object({
  file_path: z.string().startsWith("/"),
  width: z.number().catch(0),
  height: z.number().catch(0),
  aspect_ratio: z.number().catch(0),
  iso_639_1: z.string().nullish().catch(null),
  vote_average: z.number().catch(0),
  vote_count: z.number().catch(0),
});
export type TmdbImage = z.output<typeof ImageSchema>;

const DetailsSchema = z.object({
  id: z.number(),
  title: optionalString,
  name: optionalString,
  release_date: optionalString,
  first_air_date: optionalString,
  tagline: optionalString,
  overview: optionalString,
  poster_path: optionalString,
  backdrop_path: optionalString,
  images: z
    .object({ backdrops: lenientArray(ImageSchema), posters: lenientArray(ImageSchema) })
    .nullish()
    .catch(null),
});

const SearchItemSchema = z.object({
  id: z.number(),
  media_type: z.enum(["movie", "tv", "person"]).optional(),
  title: optionalString,
  name: optionalString,
  original_title: optionalString,
  original_name: optionalString,
  release_date: optionalString,
  first_air_date: optionalString,
  poster_path: optionalString,
  backdrop_path: optionalString,
  overview: optionalString,
  original_language: optionalString,
  genre_ids: z.array(z.number()).catch([]),
  origin_country: z.array(z.string()).catch([]),
  popularity: z.number().catch(0),
});

const SearchSchema = z.object({ results: lenientArray(SearchItemSchema) });

export type TmdbTitle = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  year: number | null;
  tagline: string | null;
  overview: string | null;
  posterPath: string | null;
  /** Ranked best first. */
  backdrops: TmdbImage[];
};

export type TmdbSearchResult = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  originalTitle: string;
  year: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  overview: string | null;
  originalLanguage: string | null;
  /** Animation genre and a Japanese origin: a hint that this is anime. */
  looksLikeAnime: boolean;
};

function yearOf(date: string | null | undefined): number | null {
  const year = Number(date?.slice(0, 4));
  return Number.isInteger(year) && year > 1800 ? year : null;
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}`, accept: "application/json" };
}

/**
 * Backdrops ranked by: no language (no text burned in), then wide, then high
 * resolution, then well voted (a small prior keeps 1-vote images in check).
 */
export function rankBackdrops(images: readonly TmdbImage[]): TmdbImage[] {
  const score = (image: TmdbImage) => {
    const ratio = image.aspect_ratio || (image.height ? image.width / image.height : 0);
    return [
      image.iso_639_1 ? 0 : 1,
      ratio >= 1.7 ? 1 : 0,
      image.width >= 1920 ? 2 : image.width >= 1280 ? 1 : 0,
      (image.vote_average * image.vote_count + 5 * 3) / (image.vote_count + 3),
    ];
  };
  return images
    .map((image) => ({ image, key: score(image) }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) {
        const diff = (b.key[i] ?? 0) - (a.key[i] ?? 0);
        if (diff !== 0) return diff;
      }
      return 0;
    })
    .map(({ image }) => image);
}

/** The TMDB tagline, or the first sentence of the overview when there is none. */
export function taglineOrFirstSentence(
  tagline: string | null | undefined,
  overview: string | null | undefined,
): string | null {
  const cleanTagline = tagline?.trim();
  if (cleanTagline) return cleanTagline;
  const text = overview?.trim();
  if (!text) return null;
  const sentence = /^[\s\S]*?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
  return sentence.length > 180 ? `${sentence.slice(0, 177).trimEnd()}…` : sentence;
}

/** Details and images for one title in a single request (images are appended). */
export async function fetchTmdbTitle(
  ref: TmdbRef,
  token: string | undefined,
  options: RequestOptions = {},
): Promise<ApiResult<TmdbTitle>> {
  if (!token) return fail("missing-token");

  const url = new URL(`${API}/${ref.mediaType}/${ref.id}`);
  url.searchParams.set("language", "en-US");
  url.searchParams.set("append_to_response", "images");
  url.searchParams.set("include_image_language", "null,en");

  const result = await requestJson(url, { headers: authHeaders(token) }, options);
  if (!result.ok) return result;

  const parsed = DetailsSchema.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  const data = parsed.data;

  const backdrops = rankBackdrops(data.images?.backdrops ?? []);
  if (backdrops.length === 0 && data.backdrop_path) {
    backdrops.push({
      file_path: data.backdrop_path,
      width: 0,
      height: 0,
      aspect_ratio: 1.78,
      iso_639_1: null,
      vote_average: 0,
      vote_count: 0,
    });
  }

  return {
    ok: true,
    data: {
      id: data.id,
      mediaType: ref.mediaType,
      title: data.title ?? data.name ?? "",
      year: yearOf(data.release_date ?? data.first_air_date),
      tagline: data.tagline?.trim() || null,
      overview: data.overview?.trim() || null,
      posterPath: data.poster_path ?? null,
      backdrops,
    },
  };
}

export async function searchTmdb(
  query: string,
  params: { mediaType: "movie" | "tv" | "multi"; year?: number | null },
  token: string | undefined,
  options: RequestOptions = {},
): Promise<ApiResult<TmdbSearchResult[]>> {
  if (!token) return fail("missing-token");
  const trimmed = query.trim();
  if (!trimmed) return { ok: true, data: [] };

  const url = new URL(`${API}/search/${params.mediaType}`);
  url.searchParams.set("query", trimmed);
  url.searchParams.set("include_adult", "false");
  url.searchParams.set("language", "en-US");
  if (params.year && params.mediaType === "movie") url.searchParams.set("year", String(params.year));
  if (params.year && params.mediaType === "tv") {
    url.searchParams.set("first_air_date_year", String(params.year));
  }

  const result = await requestJson(url, { headers: authHeaders(token) }, options);
  if (!result.ok) return result;
  const parsed = SearchSchema.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");

  const data = parsed.data.results.flatMap((item): TmdbSearchResult[] => {
    const mediaType =
      params.mediaType === "multi" ? item.media_type : params.mediaType;
    if (mediaType !== "movie" && mediaType !== "tv") return [];
    const title = item.title ?? item.name ?? "";
    return [
      {
        id: item.id,
        mediaType,
        title,
        originalTitle: item.original_title ?? item.original_name ?? title,
        year: yearOf(item.release_date ?? item.first_air_date),
        posterPath: item.poster_path ?? null,
        backdropPath: item.backdrop_path ?? null,
        overview: item.overview ?? null,
        originalLanguage: item.original_language ?? null,
        looksLikeAnime:
          item.genre_ids.includes(16) &&
          (item.original_language === "ja" || item.origin_country.includes("JP")),
      },
    ];
  });
  return { ok: true, data };
}

/** An exact (normalized) title match within a year of the quote's year, or null. */
export function pickTmdbMatch(
  results: readonly TmdbSearchResult[],
  title: string,
  year: number,
): TmdbSearchResult | null {
  const wanted = normalizeForCompare(title);
  const matches = results.filter(
    (result) =>
      (normalizeForCompare(result.title) === wanted ||
        normalizeForCompare(result.originalTitle) === wanted) &&
      result.year !== null &&
      Math.abs(result.year - year) <= 1,
  );
  return matches.find((result) => result.year === year) ?? matches[0] ?? null;
}

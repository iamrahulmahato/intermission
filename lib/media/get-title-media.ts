import "server-only";
import { cacheLife } from "next/cache";
import type { TitleRef } from "@/lib/quotes/titles";
import { fetchAniListById, pickAniListMatch, searchAniList } from "./anilist";
import { describeFailure, type ApiResult } from "./http";
import type { TitleMedia } from "./resolve";
import { fetchTmdbTitle, pickTmdbMatch, searchTmdb, taglineOrFirstSentence } from "./tmdb";

type MediaRef = Pick<TitleRef, "title" | "year" | "type" | "tmdb" | "anilistId">;

let warnedAboutToken = false;

function label(ref: MediaRef): string {
  return `"${ref.title}" (${ref.year})`;
}

/** A failure worth retrying soon. A clean "not found" or a missing token is not. */
function isTransient(result: ApiResult<unknown>): boolean {
  return !result.ok && result.reason !== "not-found" && result.reason !== "missing-token";
}

async function resolveTmdb(ref: MediaRef, token: string | undefined) {
  if (!token) {
    if (!warnedAboutToken) {
      warnedAboutToken = true;
      console.warn("[media] TMDB_READ_TOKEN is not set, so stills and posters fall back to AniList or gradients.");
    }
    return { media: null, transient: false };
  }

  let tmdbRef = ref.tmdb;
  if (!tmdbRef) {
    const mediaType = ref.type === "movie" ? "movie" : ref.type === "series" ? "tv" : "multi";
    const search = await searchTmdb(ref.title, { mediaType, year: mediaType === "multi" ? null : ref.year }, token);
    if (!search.ok) {
      console.warn(`[media] TMDB search failed for ${label(ref)}: ${describeFailure(search)}`);
      return { media: null, transient: isTransient(search) };
    }
    const match = pickTmdbMatch(search.data, ref.title, ref.year);
    if (!match) {
      console.info(`[media] No exact TMDB match for ${label(ref)}. Add a "tmdb" id to its quotes to pick one.`);
      return { media: null, transient: false };
    }
    tmdbRef = { id: match.id, mediaType: match.mediaType };
    console.info(
      `[media] Found TMDB id for ${label(ref)}: add "tmdb": { "id": ${match.id}, "mediaType": "${match.mediaType}" } to its quotes in data/quotes.json.`,
    );
  }

  const details = await fetchTmdbTitle(tmdbRef, token);
  if (!details.ok) {
    console.warn(`[media] TMDB details failed for ${label(ref)}: ${describeFailure(details)}`);
    return { media: null, transient: isTransient(details) };
  }

  return {
    transient: false,
    media: {
      id: details.data.id,
      mediaType: details.data.mediaType,
      backdrops: details.data.backdrops.slice(0, 8).map((image) => image.file_path),
      posterPath: details.data.posterPath,
      tagline: taglineOrFirstSentence(details.data.tagline, details.data.overview),
    },
  };
}

async function resolveAniList(ref: MediaRef) {
  if (ref.type !== "anime") return { media: null, transient: false };

  let result;
  if (ref.anilistId) {
    result = await fetchAniListById(ref.anilistId);
  } else {
    const search = await searchAniList(ref.title);
    if (!search.ok) {
      console.warn(`[media] AniList search failed for ${label(ref)}: ${describeFailure(search)}`);
      return { media: null, transient: isTransient(search) };
    }
    const match = pickAniListMatch(search.data, ref.title, ref.year);
    if (!match) {
      console.info(`[media] No exact AniList match for ${label(ref)}. Add an "anilistId" to its quotes to pick one.`);
      return { media: null, transient: false };
    }
    console.info(`[media] Found AniList id for ${label(ref)}: add "anilistId": ${match.id} to its quotes.`);
    result = { ok: true as const, data: match };
  }

  if (!result.ok) {
    console.warn(`[media] AniList failed for ${label(ref)}: ${describeFailure(result)}`);
    return { media: null, transient: isTransient(result) };
  }
  const { id, banner, cover, color } = result.data;
  return { media: { id, banner, cover, color }, transient: false };
}

/**
 * Media for one title, fetched once and cached for a day. When an API fails,
 * the partial result is cached for minutes instead, so it retries soon.
 * Never throws: pages always get something to render.
 */
export async function getTitleMedia(ref: MediaRef): Promise<TitleMedia> {
  "use cache";

  try {
    const token = process.env.TMDB_READ_TOKEN?.trim() || undefined;
    const [tmdb, anilist] = await Promise.all([resolveTmdb(ref, token), resolveAniList(ref)]);
    if (tmdb.transient || anilist.transient) {
      cacheLife("minutes");
    } else {
      cacheLife("days");
    }
    return { tmdb: tmdb.media, anilist: anilist.media };
  } catch (error) {
    console.warn(`[media] Unexpected error for ${label(ref)}:`, error instanceof Error ? error.message : error);
    cacheLife("minutes");
    return { tmdb: null, anilist: null };
  }
}

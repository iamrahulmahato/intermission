import { fnv1a } from "@/lib/quotes/ids";
import type { QuoteType } from "@/lib/quotes/schema";
import { tmdbPageUrl, tmdbSrc } from "./tmdb-urls";

export const DEFAULT_ACCENT = "#F2A541";

/** Everything we know about a title's media. Serializable, so it can be cached. */
export type TitleMedia = {
  tmdb: {
    id: number;
    mediaType: "movie" | "tv";
    /** Ranked TMDB file paths, best first. */
    backdrops: string[];
    posterPath: string | null;
    tagline: string | null;
  } | null;
  anilist: {
    id: number;
    banner: string | null;
    cover: string | null;
    color: string | null;
  } | null;
};

export const EMPTY_MEDIA: TitleMedia = { tmdb: null, anilist: null };

export type Still =
  | { source: "tmdb"; src: string; path: string }
  | { source: "anilist-banner"; src: string }
  | { source: "anilist-cover"; src: string }
  | { source: "gradient" };

export type Poster = { source: "tmdb" | "anilist"; src: string } | null;

/** How many of the top-ranked backdrops a title's quotes rotate through. */
const BACKDROP_VARIETY = 5;

/**
 * The image behind a quote, in fallback order:
 * a pinned TMDB still, the best TMDB backdrops (each quote of a title gets its
 * own, chosen by id), the AniList banner, the AniList cover, then a gradient.
 */
export function chooseStill(
  quote: { id: string; backdropPath: string | null },
  media: TitleMedia | null,
): Still {
  if (quote.backdropPath) {
    return { source: "tmdb", path: quote.backdropPath, src: tmdbSrc(quote.backdropPath, "backdrop") };
  }

  const backdrops = media?.tmdb?.backdrops ?? [];
  if (backdrops.length > 0) {
    const pool = backdrops.slice(0, BACKDROP_VARIETY);
    const path = pool[fnv1a(quote.id) % pool.length];
    if (path) return { source: "tmdb", path, src: tmdbSrc(path, "backdrop") };
  }

  if (media?.anilist?.banner) return { source: "anilist-banner", src: media.anilist.banner };
  if (media?.anilist?.cover) return { source: "anilist-cover", src: media.anilist.cover };
  return { source: "gradient" };
}

export function choosePoster(media: TitleMedia | null): Poster {
  if (media?.tmdb?.posterPath) {
    return { source: "tmdb", src: tmdbSrc(media.tmdb.posterPath, "poster") };
  }
  if (media?.anilist?.cover) return { source: "anilist", src: media.anilist.cover };
  return null;
}

/** AniList's cover color for anime when available, otherwise the warm amber. */
export function chooseAccent(type: QuoteType, media: TitleMedia | null): string {
  if (type === "anime" && media?.anilist?.color) return media.anilist.color;
  return DEFAULT_ACCENT;
}

/** Where "Watch it when you're ready" links: TMDB's page, or AniList's for anime without one. */
export function chooseInfoLink(media: TitleMedia | null): { href: string; label: string } | null {
  if (media?.tmdb) {
    return { href: `${tmdbPageUrl(media.tmdb.id, media.tmdb.mediaType)}/watch`, label: "Where to watch on TMDB" };
  }
  if (media?.anilist) {
    return { href: `https://anilist.co/anime/${media.anilist.id}`, label: "See it on AniList" };
  }
  return null;
}

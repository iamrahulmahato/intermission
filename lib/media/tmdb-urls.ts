export const TMDB_IMAGE_HOST = "https://image.tmdb.org/t/p";

export type TmdbImageKind = "backdrop" | "poster";

/** TMDB's own fixed widths. Anything wider uses "original". */
export const TMDB_SIZES: Record<TmdbImageKind, readonly number[]> = {
  backdrop: [300, 780, 1280],
  poster: [185, 342, 500, 780],
};

export function tmdbSizeFor(kind: TmdbImageKind, width: number): string {
  const size = TMDB_SIZES[kind].find((candidate) => candidate >= width);
  return size ? `w${size}` : "original";
}

/** A fixed-size URL, for places that don't go through next/image (OG images, emails). */
export function tmdbImageUrl(path: string, kind: TmdbImageKind, width: number): string {
  return `${TMDB_IMAGE_HOST}/${tmdbSizeFor(kind, width)}${path}`;
}

/**
 * The `src` we hand to next/image. The custom loader reads `kind` from the
 * query string and swaps in the right TMDB size for each requested width.
 */
export function tmdbSrc(path: string, kind: TmdbImageKind): string {
  return `${TMDB_IMAGE_HOST}/original${path}?kind=${kind}`;
}

const TMDB_PATH = /^\/t\/p\/(?:w\d+|original)(\/[^/]+)$/;

export function parseTmdbSrc(src: string): { path: string; kind: TmdbImageKind } | null {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.hostname !== "image.tmdb.org") return null;
  const match = TMDB_PATH.exec(url.pathname);
  if (!match?.[1]) return null;
  const kind = url.searchParams.get("kind") === "poster" ? "poster" : "backdrop";
  return { path: match[1], kind };
}

export function tmdbPageUrl(id: number, mediaType: "movie" | "tv"): string {
  return `https://www.themoviedb.org/${mediaType}/${id}`;
}

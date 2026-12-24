const TMDB_IMAGE_HOST = "https://image.tmdb.org/t/p";

type TmdbImageKind = "backdrop" | "poster";

/** TMDB's own fixed widths. Anything wider uses "original". */
const TMDB_SIZES: Record<TmdbImageKind, readonly number[]> = {
  backdrop: [300, 780, 1280],
  poster: [185, 342, 500, 780],
};

function tmdbSizeFor(kind: TmdbImageKind, width: number): string {
  const size = TMDB_SIZES[kind].find((candidate) => candidate >= width);
  return size ? `w${size}` : "original";
}

export function tmdbImageUrl(path: string, kind: TmdbImageKind, width: number): string {
  return `${TMDB_IMAGE_HOST}/${tmdbSizeFor(kind, width)}${path}`;
}

/** `?kind=` tells the custom image loader which TMDB size list to use. */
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

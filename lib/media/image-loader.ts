"use client";

import { parseTmdbSrc, tmdbImageUrl } from "./tmdb-urls";

type LoaderProps = { src: string; width: number; quality?: number };

/** Maps TMDB images to TMDB's own sizes instead of Vercel's optimizer. Other images must set `unoptimized`. */
export default function imageLoader({ src, width }: LoaderProps): string {
  const tmdb = parseTmdbSrc(src);
  if (!tmdb) return src;
  return tmdbImageUrl(tmdb.path, tmdb.kind, width);
}

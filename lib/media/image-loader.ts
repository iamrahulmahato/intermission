"use client";

import { parseTmdbSrc, tmdbImageUrl } from "./tmdb-urls";

type LoaderProps = { src: string; width: number; quality?: number };

/**
 * Global next/image loader. TMDB images are mapped to TMDB's own sizes
 * (backdrops: w300, w780, w1280, original; posters: w185, w342, w500, w780,
 * original) instead of going through Vercel's image optimizer.
 * Other images are expected to use the `unoptimized` prop.
 */
export default function imageLoader({ src, width }: LoaderProps): string {
  const tmdb = parseTmdbSrc(src);
  if (!tmdb) return src;
  return tmdbImageUrl(tmdb.path, tmdb.kind, width);
}

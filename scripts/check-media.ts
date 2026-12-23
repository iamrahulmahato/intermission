/**
 * Smoke test for the media APIs. Prints counts and ids only.
 *
 *   npx tsx scripts/check-media.ts
 */
import { existsSync } from "node:fs";
import { fetchAniListById, pickAniListMatch, searchAniList } from "../lib/media/anilist";
import { fetchTmdbTitle, pickTmdbMatch, searchTmdb } from "../lib/media/tmdb";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  const token = process.env.TMDB_READ_TOKEN?.trim();
  console.log(`TMDB token present: ${Boolean(token)}`);

  const movie = await fetchTmdbTitle({ id: 1246, mediaType: "movie" }, token);
  if (movie.ok) {
    const textless = movie.data.backdrops.filter((b) => !b.iso_639_1).length;
    console.log(
      `TMDB movie 1246: ${movie.data.backdrops.length} backdrops (${textless} textless), poster: ${Boolean(movie.data.posterPath)}, tagline: ${Boolean(movie.data.tagline)}`,
    );
    const best = movie.data.backdrops[0];
    if (best) console.log(`  best backdrop: ${best.width}x${best.height}, language: ${best.iso_639_1 ?? "none"}`);
  } else {
    console.log(`TMDB movie failed: ${movie.reason}`);
  }

  const search = await searchTmdb("Spirited Away", { mediaType: "multi" }, token);
  if (search.ok) {
    const match = pickTmdbMatch(search.data, "Spirited Away", 2001);
    console.log(`TMDB multi search: ${search.data.length} results, exact match: ${match ? `${match.mediaType} ${match.id}, looks like anime: ${match.looksLikeAnime}` : "none"}`);
  } else {
    console.log(`TMDB search failed: ${search.reason}`);
  }

  const anime = await searchAniList("Frieren: Beyond Journey's End");
  if (anime.ok) {
    const match = pickAniListMatch(anime.data, "Frieren: Beyond Journey's End", 2023);
    console.log(`AniList search: ${anime.data.length} results, exact match: ${match ? `id ${match.id}, banner: ${Boolean(match.banner)}, color: ${match.color}` : "none"}`);
    if (match) {
      const byId = await fetchAniListById(match.id);
      console.log(`AniList by id: ${byId.ok ? "ok" : byId.reason}`);
    }
  } else {
    console.log(`AniList search failed: ${anime.reason}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

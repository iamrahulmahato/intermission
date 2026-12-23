import { describe, expect, it, vi } from "vitest";
import { fetchAniListById, pickAniListMatch, searchAniList, type AniListMedia } from "@/lib/media/anilist";
import type { FetchLike } from "@/lib/media/http";
import { fetchTmdbTitle, pickTmdbMatch, searchTmdb, type TmdbSearchResult } from "@/lib/media/tmdb";
import { jsonResponse } from "./helpers";

const ref = { id: 1, mediaType: "movie" as const };

function fetchReturning(response: Response | (() => Promise<Response>)): FetchLike {
  return vi.fn(async () => (typeof response === "function" ? response() : response));
}

function fetchThrowing(error: unknown): FetchLike {
  return vi.fn(async () => {
    throw error;
  });
}

describe("TMDB errors never throw", () => {
  it("skips the request when there is no token", async () => {
    const fetch = fetchReturning(jsonResponse({}));
    await expect(fetchTmdbTitle(ref, undefined, { fetch })).resolves.toEqual({ ok: false, reason: "missing-token" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    [500, "http"],
    [503, "http"],
    [401, "http"],
    [404, "not-found"],
  ])("maps HTTP %i to %s", async (status, reason) => {
    const result = await fetchTmdbTitle(ref, "token", { fetch: fetchReturning(new Response("{}", { status })) });
    expect(result).toEqual({ ok: false, reason, status });
  });

  it("reports rate limits with Retry-After", async () => {
    const response = new Response("{}", { status: 429, headers: { "retry-after": "10" } });
    const result = await fetchTmdbTitle(ref, "token", { fetch: fetchReturning(response) });
    expect(result).toEqual({ ok: false, reason: "rate-limited", status: 429, retryAfterSeconds: 10 });
  });

  it("handles network errors and timeouts", async () => {
    await expect(
      fetchTmdbTitle(ref, "token", { fetch: fetchThrowing(new TypeError("fetch failed")) }),
    ).resolves.toEqual({ ok: false, reason: "network" });
    await expect(
      fetchTmdbTitle(ref, "token", { fetch: fetchThrowing(new DOMException("slow", "TimeoutError")) }),
    ).resolves.toEqual({ ok: false, reason: "timeout" });
  });

  it("handles invalid JSON and unexpected shapes", async () => {
    const notJson = new Response("<html>oops</html>", { status: 200 });
    await expect(fetchTmdbTitle(ref, "token", { fetch: fetchReturning(notJson) })).resolves.toMatchObject({
      ok: false,
      reason: "bad-response",
    });
    await expect(
      fetchTmdbTitle(ref, "token", { fetch: fetchReturning(jsonResponse({ nope: true })) }),
    ).resolves.toEqual({ ok: false, reason: "bad-response" });
  });

  it("keeps good images and drops broken ones", async () => {
    const body = {
      id: 1,
      title: "Test Movie",
      release_date: "2000-05-01",
      tagline: "",
      overview: "A made-up overview. More text.",
      poster_path: "/poster.jpg",
      images: {
        backdrops: [
          { file_path: "/good.jpg", width: 1920, height: 1080, aspect_ratio: 1.78, iso_639_1: null, vote_average: 5, vote_count: 2 },
          { width: 10 },
          "garbage",
        ],
        posters: "not an array",
      },
    };
    const result = await fetchTmdbTitle(ref, "token", { fetch: fetchReturning(jsonResponse(body)) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.backdrops.map((b) => b.file_path)).toEqual(["/good.jpg"]);
    expect(result.data.year).toBe(2000);
    expect(result.data.posterPath).toBe("/poster.jpg");
  });

  it("sends the token as a Bearer header and asks for textless images", async () => {
    const fetch = fetchReturning(jsonResponse({ id: 1, title: "Test Movie" }));
    await fetchTmdbTitle({ id: 7, mediaType: "tv" }, "secret-token", { fetch });
    const [url, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(String(url)).toContain("/tv/7?");
    expect(String(url)).toContain("include_image_language=null%2Cen");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer secret-token");
  });

  it("parses search results and flags likely anime", async () => {
    const body = {
      results: [
        { id: 5, media_type: "tv", name: "Test Anime", original_name: "テスト", first_air_date: "2001-04-01", genre_ids: [16], original_language: "ja", origin_country: ["JP"] },
        { id: 6, media_type: "person", name: "Someone" },
        { id: 7, media_type: "movie", title: "Test Movie", release_date: "2000-01-01" },
      ],
    };
    const result = await searchTmdb("test", { mediaType: "multi" }, "token", { fetch: fetchReturning(jsonResponse(body)) });
    expect(result.ok && result.data.map((r) => [r.id, r.mediaType, r.looksLikeAnime])).toEqual([
      [5, "tv", true],
      [7, "movie", false],
    ]);
  });

  it("only accepts exact title matches within a year", () => {
    const result = (title: string, year: number | null): TmdbSearchResult => ({
      id: Math.round(Math.random() * 1000),
      mediaType: "movie",
      title,
      originalTitle: title,
      year,
      posterPath: null,
      backdropPath: null,
      overview: null,
      originalLanguage: "en",
      looksLikeAnime: false,
    });
    const results = [result("Example Movie 2", 2000), result("Example Movie", 2005), result("Example Movie", 2001)];
    expect(pickTmdbMatch(results, "Example Movie", 2000)?.year).toBe(2001);
    expect(pickTmdbMatch(results, "Example Movie", 1990)).toBeNull();
    expect(pickTmdbMatch(results, "example movie!", 2005)?.year).toBe(2005);
  });
});

describe("AniList errors never throw", () => {
  it("reports rate limits, server errors and network problems", async () => {
    await expect(
      fetchAniListById(1, { fetch: fetchReturning(new Response("{}", { status: 429, headers: { "retry-after": "30" } })) }),
    ).resolves.toEqual({ ok: false, reason: "rate-limited", status: 429, retryAfterSeconds: 30 });
    await expect(fetchAniListById(1, { fetch: fetchReturning(new Response("", { status: 500 })) })).resolves.toEqual({
      ok: false,
      reason: "http",
      status: 500,
    });
    await expect(searchAniList("x", { fetch: fetchThrowing(new TypeError("offline")) })).resolves.toEqual({
      ok: false,
      reason: "network",
    });
  });

  it("treats a missing Media as not found and garbage as a bad response", async () => {
    await expect(fetchAniListById(1, { fetch: fetchReturning(jsonResponse({ data: { Media: null } })) })).resolves.toEqual({
      ok: false,
      reason: "not-found",
    });
    await expect(fetchAniListById(1, { fetch: fetchReturning(jsonResponse({ errors: [{}] })) })).resolves.toEqual({
      ok: false,
      reason: "bad-response",
    });
  });

  it("keeps valid fields and drops an invalid color", async () => {
    const media = {
      id: 9,
      title: { romaji: "Tesuto", english: "Test Anime", native: null },
      synonyms: ["TA"],
      seasonYear: 2001,
      bannerImage: "https://s4.anilist.co/banner.jpg",
      coverImage: { extraLarge: "https://s4.anilist.co/cover.jpg", color: "not-a-color" },
    };
    const result = await fetchAniListById(9, { fetch: fetchReturning(jsonResponse({ data: { Media: media } })) });
    expect(result).toEqual({
      ok: true,
      data: {
        id: 9,
        titles: ["Test Anime", "Tesuto", "TA"],
        year: 2001,
        format: null,
        banner: "https://s4.anilist.co/banner.jpg",
        cover: "https://s4.anilist.co/cover.jpg",
        color: null,
      },
    });
  });

  it("only accepts exact title matches", () => {
    const media = (id: number, titles: string[], year: number | null): AniListMedia => ({
      id, titles, year, format: "TV", banner: null, cover: null, color: null,
    });
    const results = [media(1, ["Test Anime Season 2"], 2003), media(2, ["Tesuto", "Test Anime"], 2001)];
    expect(pickAniListMatch(results, "Test Anime", 2001)?.id).toBe(2);
    expect(pickAniListMatch(results, "Test Anime", 1980)).toBeNull();
    expect(pickAniListMatch(results, "Unrelated", null)).toBeNull();
  });
});

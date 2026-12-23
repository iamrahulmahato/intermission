import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/media/image-loader";
import {
  DEFAULT_ACCENT,
  chooseAccent,
  chooseInfoLink,
  choosePoster,
  chooseStill,
  type TitleMedia,
} from "@/lib/media/resolve";
import { rankBackdrops, taglineOrFirstSentence, type TmdbImage } from "@/lib/media/tmdb";
import { tmdbSrc } from "@/lib/media/tmdb-urls";

const fullMedia: TitleMedia = {
  tmdb: {
    id: 10,
    mediaType: "movie",
    backdrops: ["/b1.jpg", "/b2.jpg", "/b3.jpg", "/b4.jpg", "/b5.jpg", "/b6.jpg"],
    posterPath: "/p1.jpg",
    tagline: "A made-up tagline.",
  },
  anilist: { id: 20, banner: "https://s4.anilist.co/banner.jpg", cover: "https://s4.anilist.co/cover.jpg", color: "#e4a15d" },
};

describe("image fallback chain", () => {
  const quote = { id: "test-quote", backdropPath: null };

  it("uses a pinned TMDB still first", () => {
    const still = chooseStill({ id: "x", backdropPath: "/pinned.jpg" }, fullMedia);
    expect(still).toEqual({ source: "tmdb", path: "/pinned.jpg", src: tmdbSrc("/pinned.jpg", "backdrop") });
  });

  it("then a TMDB backdrop from the top five, stable per quote", () => {
    const still = chooseStill(quote, fullMedia);
    expect(still.source).toBe("tmdb");
    if (still.source !== "tmdb") return;
    expect(fullMedia.tmdb?.backdrops.slice(0, 5)).toContain(still.path);
    expect(chooseStill(quote, fullMedia)).toEqual(still);
  });

  it("spreads a title's quotes across different backdrops", () => {
    const paths = new Set(
      Array.from({ length: 30 }, (_, i) => {
        const still = chooseStill({ id: `quote-${i}`, backdropPath: null }, fullMedia);
        return still.source === "tmdb" ? still.path : null;
      }),
    );
    expect(paths.size).toBeGreaterThan(1);
  });

  it("then the AniList banner, then the AniList cover", () => {
    const noTmdb: TitleMedia = { ...fullMedia, tmdb: null };
    expect(chooseStill(quote, noTmdb)).toEqual({ source: "anilist-banner", src: "https://s4.anilist.co/banner.jpg" });

    const noBanner: TitleMedia = { tmdb: null, anilist: { id: 20, banner: null, cover: "https://s4.anilist.co/cover.jpg", color: null } };
    expect(chooseStill(quote, noBanner)).toEqual({ source: "anilist-cover", src: "https://s4.anilist.co/cover.jpg" });
  });

  it("falls back to TMDB backdrops being empty, then to a gradient", () => {
    const emptyTmdb: TitleMedia = { tmdb: { ...fullMedia.tmdb!, backdrops: [] }, anilist: null };
    expect(chooseStill(quote, emptyTmdb)).toEqual({ source: "gradient" });
    expect(chooseStill(quote, { tmdb: null, anilist: null })).toEqual({ source: "gradient" });
    expect(chooseStill(quote, null)).toEqual({ source: "gradient" });
  });

  it("picks posters from TMDB, then AniList, then none", () => {
    expect(choosePoster(fullMedia)).toEqual({ source: "tmdb", src: tmdbSrc("/p1.jpg", "poster") });
    expect(choosePoster({ ...fullMedia, tmdb: null })).toEqual({ source: "anilist", src: "https://s4.anilist.co/cover.jpg" });
    expect(choosePoster(null)).toBeNull();
  });

  it("uses AniList's cover color as the accent for anime only", () => {
    expect(chooseAccent("anime", fullMedia)).toBe("#e4a15d");
    expect(chooseAccent("movie", fullMedia)).toBe(DEFAULT_ACCENT);
    expect(chooseAccent("anime", { tmdb: null, anilist: null })).toBe(DEFAULT_ACCENT);
  });

  it("links to TMDB's watch page, or AniList when there is no TMDB entry", () => {
    expect(chooseInfoLink(fullMedia)?.href).toBe("https://www.themoviedb.org/movie/10/watch");
    expect(chooseInfoLink({ tmdb: null, anilist: fullMedia.anilist })?.href).toBe("https://anilist.co/anime/20");
    expect(chooseInfoLink(null)).toBeNull();
  });
});

describe("image loader", () => {
  it("maps widths to TMDB backdrop sizes", () => {
    const src = tmdbSrc("/still.jpg", "backdrop");
    const at = (width: number) => imageLoader({ src, width });
    expect(at(200)).toBe("https://image.tmdb.org/t/p/w300/still.jpg");
    expect(at(640)).toBe("https://image.tmdb.org/t/p/w780/still.jpg");
    expect(at(1080)).toBe("https://image.tmdb.org/t/p/w1280/still.jpg");
    expect(at(1920)).toBe("https://image.tmdb.org/t/p/original/still.jpg");
  });

  it("maps widths to TMDB poster sizes", () => {
    const src = tmdbSrc("/poster.jpg", "poster");
    const at = (width: number) => imageLoader({ src, width });
    expect(at(150)).toBe("https://image.tmdb.org/t/p/w185/poster.jpg");
    expect(at(300)).toBe("https://image.tmdb.org/t/p/w342/poster.jpg");
    expect(at(500)).toBe("https://image.tmdb.org/t/p/w500/poster.jpg");
    expect(at(750)).toBe("https://image.tmdb.org/t/p/w780/poster.jpg");
    expect(at(1200)).toBe("https://image.tmdb.org/t/p/original/poster.jpg");
  });

  it("never returns the src unchanged for TMDB images and passes others through", () => {
    const src = tmdbSrc("/still.jpg", "backdrop");
    for (const width of [16, 400, 828, 1280, 3840]) expect(imageLoader({ src, width })).not.toBe(src);
    expect(imageLoader({ src: "https://s4.anilist.co/x.jpg", width: 640 })).toBe("https://s4.anilist.co/x.jpg");
    expect(imageLoader({ src: "/local.png", width: 640 })).toBe("/local.png");
  });
});

describe("backdrop ranking", () => {
  const image = (overrides: Partial<TmdbImage>): TmdbImage => ({
    file_path: "/x.jpg",
    width: 1920,
    height: 1080,
    aspect_ratio: 1.778,
    iso_639_1: null,
    vote_average: 5,
    vote_count: 1,
    ...overrides,
  });

  it("prefers no language, then wide, then high resolution, then votes", () => {
    const ranked = rankBackdrops([
      image({ file_path: "/english-loved.jpg", iso_639_1: "en", vote_average: 10, vote_count: 500 }),
      image({ file_path: "/narrow.jpg", aspect_ratio: 1.33 }),
      image({ file_path: "/small.jpg", width: 780, height: 439 }),
      image({ file_path: "/textless-loved.jpg", vote_average: 6, vote_count: 40 }),
      image({ file_path: "/textless-ok.jpg", vote_average: 5.2, vote_count: 3 }),
    ]);
    expect(ranked.map((i) => i.file_path)).toEqual([
      "/textless-loved.jpg",
      "/textless-ok.jpg",
      "/small.jpg",
      "/narrow.jpg",
      "/english-loved.jpg",
    ]);
  });
});

describe("tagline", () => {
  it("uses the tagline, else the first sentence of the overview", () => {
    expect(taglineOrFirstSentence("  A made-up tagline. ", "Overview.")).toBe("A made-up tagline.");
    expect(taglineOrFirstSentence("", "First made-up sentence. Second one.")).toBe("First made-up sentence.");
    expect(taglineOrFirstSentence(null, "No full stop here")).toBe("No full stop here");
    expect(taglineOrFirstSentence(null, null)).toBeNull();
    expect(taglineOrFirstSentence(null, "x".repeat(300))?.length).toBeLessThanOrEqual(180);
  });
});

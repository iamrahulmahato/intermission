import type { Quote } from "@/lib/quotes/schema";

/** Made-up quote for tests. The text is never a real line. */
export function makeQuote(overrides: Partial<Quote> = {}): Quote {
  return {
    id: "test-movie-2000-test-person-abc1234",
    text: "Made-up test line",
    character: "Test Person",
    title: "Test Movie",
    year: 2000,
    type: "movie",
    tmdb: null,
    anilistId: null,
    moods: ["lost"],
    context: "",
    spoiler: false,
    translation: null,
    backdropPath: null,
    verified: false,
    ...overrides,
  };
}

/** Small seeded PRNG (mulberry32) so random tests are repeatable. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

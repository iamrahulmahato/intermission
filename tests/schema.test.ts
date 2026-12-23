import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { QuotesFileError, findQuoteProblems, parseQuotesFile } from "@/lib/quotes/parse";
import { parseJsonSafely } from "@/lib/quotes/read-json";
import { makeQuote } from "./helpers";

describe("data/quotes.json", () => {
  it("passes the schema", () => {
    const source = readFileSync(join(process.cwd(), "data/quotes.json"), "utf8");
    const raw = parseJsonSafely(source, "data/quotes.json");
    const { problems } = findQuoteProblems(raw);
    // Only entry numbers, ids and messages are shown on failure, never quote text.
    expect(problems).toEqual([]);
  });

  it("has unique ids", () => {
    const source = readFileSync(join(process.cwd(), "data/quotes.json"), "utf8");
    const quotes = parseQuotesFile(parseJsonSafely(source, "data/quotes.json"));
    expect(new Set(quotes.map((q) => q.id)).size).toBe(quotes.length);
  });
});

describe("quote schema", () => {
  const secret = "Made-up line that must never appear in errors";

  function problemsFor(entries: unknown[]) {
    return findQuoteProblems(entries).problems;
  }

  it("accepts a valid quote of each type", () => {
    const entries = [
      makeQuote({ id: "a-movie" }),
      makeQuote({ id: "a-series", type: "series", tmdb: { id: 1, mediaType: "tv" } }),
      makeQuote({ id: "an-anime-film", type: "anime", translation: "sub", tmdb: { id: 2, mediaType: "movie" } }),
      makeQuote({ id: "an-anime-show", type: "anime", translation: "dub", tmdb: { id: 3, mediaType: "tv" } }),
    ];
    expect(problemsFor(entries)).toEqual([]);
  });

  it("requires a translation for anime", () => {
    const problems = problemsFor([makeQuote({ id: "x", type: "anime", translation: null })]);
    expect(problems).toEqual([
      expect.objectContaining({ entry: 1, id: "x", path: "translation" }),
    ]);
  });

  it("checks that the TMDB media type matches the quote type", () => {
    const problems = problemsFor([
      makeQuote({ id: "m", type: "movie", tmdb: { id: 1, mediaType: "tv" } }),
      makeQuote({ id: "s", type: "series", tmdb: { id: 1, mediaType: "movie" } }),
    ]);
    expect(problems.map((p) => [p.id, p.path])).toEqual([
      ["m", "tmdb.mediaType"],
      ["s", "tmdb.mediaType"],
    ]);
  });

  it("rejects bad ids, empty moods, unknown moods, duplicates and stray fields", () => {
    const problems = problemsFor([
      makeQuote({ id: "Not Kebab" }),
      makeQuote({ id: "no-moods", moods: [] }),
      { ...makeQuote({ id: "bad-mood" }), moods: ["sleepy"] },
      makeQuote({ id: "twice", moods: ["lost", "lost"] }),
      { ...makeQuote({ id: "extra" }), rating: 5 },
    ]);
    expect(problems.map((p) => p.entry)).toEqual([1, 2, 3, 4, 5]);
    expect(problems[1]?.message).toBe("needs at least one mood");
    expect(problems[3]?.message).toBe("has the same mood twice");
  });

  it("reports duplicate ids with the first entry that used them", () => {
    const problems = problemsFor([makeQuote({ id: "same" }), makeQuote({ id: "same" })]);
    expect(problems).toEqual([
      { entry: 2, id: "same", path: "id", message: "is already used by entry #1" },
    ]);
  });

  it("says a field is missing instead of a type error", () => {
    const entry: Record<string, unknown> = { ...makeQuote({ id: "gap" }) };
    delete entry.character;
    expect(problemsFor([entry])).toEqual([
      { entry: 1, id: "gap", path: "character", message: "is missing" },
    ]);
  });

  it("throws a readable error that names the entry and never includes quote text", () => {
    const entries = [makeQuote({ id: "fine", text: secret }), makeQuote({ id: "broken", text: secret, moods: [] })];
    let error: unknown;
    try {
      parseQuotesFile(entries);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(QuotesFileError);
    const message = (error as Error).message;
    expect(message).toContain('entry #2 (id "broken"): moods needs at least one mood');
    expect(message).not.toContain(secret);
  });

  it("rejects a file that isn't an array", () => {
    expect(findQuoteProblems({ quotes: [] }).problems[0]?.message).toBe(
      "must be a JSON array of quotes",
    );
  });

  it("reports JSON syntax errors by line and column only", () => {
    const source = `[\n  { "id": "a", "text": "${secret}" \n  "x": 1 }\n]`;
    expect(() => parseJsonSafely(source, "data/quotes.json")).toThrowError(/line \d+, column \d+/);
    try {
      parseJsonSafely(source, "data/quotes.json");
    } catch (error) {
      expect((error as Error).message).not.toContain(secret);
    }
  });
});

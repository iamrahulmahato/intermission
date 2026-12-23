import { describe, expect, it } from "vitest";
import { buildCandidates } from "@/lib/collector/build";
import { CandidateSchema } from "@/lib/collector/candidate-schema";
import { rateWindow } from "@/lib/collector/state";
import { cleanWikitext, guessYear, parseWikiquotePage } from "@/lib/collector/wikitext";
import { textFingerprint } from "@/lib/quotes/ids";

// A made-up page in Wikiquote's format. None of these lines are real quotes.
const page = `
'''Test Film''' is a 2004 made-up drama film.

== Ada Example ==
* Made-up line number one, long enough to keep.<ref>Some source</ref>
** A note under the line that should be ignored.
* [[Link|Linked words]] in a ''made-up'' line with '''bold''' bits.
* Short.

== Ben Example ==
=== Season 2 ===
* A made-up line under a season heading, still Ben's.
* A made-up speech that starts here
: and carries on in a continuation line.

== Characters ==
=== Cara Example ===
* A made-up line from a character listed under a generic heading.

== Dialogue ==
* '''Ada''': A made-up dialogue line that must be skipped.
: '''Ben''': Another one.

== Taglines ==
* A made-up tagline that must be skipped.

== Cast ==
* Someone as Ada Example
`;

describe("wikitext parsing", () => {
  it("keeps top-level bullets under character headings and strips markup", () => {
    const quotes = parseWikiquotePage(page);
    expect(quotes.map((q) => [q.character, q.text])).toEqual([
      ["Ada Example", "Made-up line number one, long enough to keep."],
      ["Ada Example", "Linked words in a made-up line with bold bits."],
      ["Ben Example", "A made-up line under a season heading, still Ben's."],
      ["Ben Example", "A made-up speech that starts here and carries on in a continuation line."],
      ["Cara Example", "A made-up line from a character listed under a generic heading."],
    ]);
  });

  it("cleans templates, comments and entities", () => {
    expect(cleanWikitext("{{w|Thing}} a &amp; b <!-- hidden --> [https://x.test label]")).toBe("a & b label");
  });

  it("guesses the year from the first sentence", () => {
    expect(guessYear(page)).toBe(2004);
    expect(guessYear("No year here.")).toBeNull();
  });
});

describe("rate window", () => {
  const now = new Date("2026-06-01T12:00:00Z");

  it("counts requests from the last hour only", () => {
    const stamps = ["2026-06-01T10:30:00Z", "2026-06-01T11:10:00Z", "2026-06-01T11:50:00Z"];
    const window = rateWindow(stamps, 10, now);
    expect(window.recent).toHaveLength(2);
    expect(window.remaining).toBe(8);
  });

  it("says when the next request frees up once the limit is reached", () => {
    const stamps = Array.from({ length: 10 }, (_, i) => new Date(now.getTime() - (50 - i) * 60_000).toISOString());
    const window = rateWindow(stamps, 10, now);
    expect(window.remaining).toBe(0);
    expect(window.nextFreeAt.toISOString()).toBe("2026-06-01T12:10:00.000Z");
  });
});

describe("candidate building", () => {
  const base = {
    title: "Test Film",
    year: 2004,
    type: "movie" as const,
    anilistId: null,
    source: { name: "Wikiquote", url: "https://en.wikiquote.org/wiki/Test_Film", license: "CC BY-SA 4.0" },
    now: new Date("2026-06-01T12:00:00Z"),
  };

  it("skips known quotes and repeats in the same batch", () => {
    const finds = [
      { text: "Made-up line A", character: "Ada" },
      { text: "made-up line a!", character: "Ada" },
      { text: "Made-up line B", character: "Ben" },
    ];
    const known = new Set([textFingerprint("Made-up line B")]);
    const { candidates, duplicates } = buildCandidates({ ...base, finds, known });
    expect(candidates.map((c) => c.text)).toEqual(["Made-up line A"]);
    expect(duplicates).toBe(2);
  });

  it("produces candidates that match the candidate schema", () => {
    const { candidates } = buildCandidates({ ...base, finds: [{ text: "Made-up line C", character: "Cara" }], known: new Set() });
    expect(candidates).toHaveLength(1);
    expect(CandidateSchema.safeParse(candidates[0]).success).toBe(true);
    expect(candidates[0]?.moods).toEqual([]);
    expect(candidates[0]?.verified).toBe(false);
  });
});

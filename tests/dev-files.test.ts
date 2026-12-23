import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeQuote } from "./helpers";

// These tests run the owner-tool file logic against a temporary folder,
// never against the real data/quotes.json or data/candidates.json.

let dir: string;

function writeData(name: string, value: unknown) {
  writeFileSync(join(dir, "data", name), JSON.stringify(value, null, 2));
}

function readData(name: string): unknown {
  return JSON.parse(readFileSync(join(dir, "data", name), "utf8"));
}

async function loadModule() {
  vi.resetModules();
  vi.spyOn(process, "cwd").mockReturnValue(dir);
  return import("@/lib/dev/quotes-file");
}

const input = {
  text: "Made-up line for the add test",
  character: "Test Person",
  title: "Test Movie",
  year: 2000,
  type: "movie" as const,
  tmdb: { id: 99, mediaType: "movie" as const },
  anilistId: null,
  moods: ["lost" as const],
  context: "",
  spoiler: false,
  translation: null,
  backdropPath: null,
};

const candidate = {
  id: "c-test-movie-abc1234",
  text: "Made-up candidate line",
  character: "Test Person",
  title: "Test Movie",
  year: 2000,
  type: "movie",
  tmdb: null,
  anilistId: null,
  moods: [],
  context: "",
  spoiler: false,
  translation: null,
  backdropPath: null,
  verified: false,
  source: { name: "Wikiquote", url: "https://en.wikiquote.org/wiki/Test_Movie", license: "CC BY-SA 4.0" },
  collectedAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "intermission-test-"));
  mkdirSync(join(dir, "data"));
  writeData("quotes.json", [makeQuote({ id: "existing-quote" })]);
  writeData("candidates.json", [candidate]);
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe("owner tools: quotes file", () => {
  it("appends a typed quote as verified, with an id that has no quote words", async () => {
    const { addQuote } = await loadModule();
    const id = await addQuote(input);
    const quotes = readData("quotes.json") as { id: string; verified: boolean }[];
    expect(quotes).toHaveLength(2);
    expect(quotes[1]).toMatchObject({ id, verified: true, title: "Test Movie" });
    expect(id.startsWith("test-movie-2000-test-person-")).toBe(true);
    expect(id).not.toContain("made-up");
  });

  it("refuses a quote that is already on the site", async () => {
    const { addQuote } = await loadModule();
    await expect(addQuote({ ...input, text: "Made-up test line" })).rejects.toThrow(/already on the site/);
  });

  it("refuses to write into a broken file and never echoes quote text", async () => {
    writeData("quotes.json", [{ ...makeQuote({ id: "broken", text: "Secret made-up text" }), moods: [] }]);
    const { addQuote } = await loadModule();
    const error = await addQuote(input).catch((e: unknown) => e as Error);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('entry #1 (id "broken")');
    expect((error as Error).message).not.toContain("Secret made-up text");
  });

  it("approves a candidate: moves it into quotes with its source, unverified unless checked", async () => {
    const { approveCandidate } = await loadModule();
    const id = await approveCandidate(candidate.id, { ...input, text: candidate.text }, false, candidate.source);
    const quotes = readData("quotes.json") as { id: string; verified: boolean; source?: unknown }[];
    expect(quotes.find((q) => q.id === id)).toMatchObject({ verified: false, source: candidate.source });
    expect(readData("candidates.json")).toEqual([]);
  });

  it("rejects a candidate and remembers only its fingerprint", async () => {
    const { rejectCandidate } = await loadModule();
    await rejectCandidate(candidate.id);
    expect(readData("candidates.json")).toEqual([]);
    const state = readData("collector-state.json") as { rejected: string[] };
    expect(state.rejected).toHaveLength(1);
    expect(JSON.stringify(state)).not.toContain(candidate.text);
  });
});

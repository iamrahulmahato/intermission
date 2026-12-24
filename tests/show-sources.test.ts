import { describe, expect, it, vi } from "vitest";
import { SHOW_SOURCES, WEB_SERIES_TITLES, parseWebSeriesDataset } from "@/lib/collector/show-sources";
import type { FetchLike } from "@/lib/media/http";
import { jsonResponse } from "./helpers";

// Made-up data in the same formats as the real sources.
const dataset = `
data = {
    "dark": [
        { "id": 1, "author": "Test Person", "quote": "A made-up line, with a comma.", "series": "dark", },
        { "id": 2, "author": None, "quote": "Another made-up line", "series": "dark" },
    ],
    "unknown_show": [ { "id": 3, "author": "Someone", "quote": "Ignored", "series": "x" } ],
}
`;

describe("web series dataset", () => {
  it("reads the Python dict literal, including None and trailing commas", () => {
    const parsed = parseWebSeriesDataset(dataset);
    expect(parsed?.dark).toEqual([
      { quote: "A made-up line, with a comma.", author: "Test Person" },
      { quote: "Another made-up line", author: "" },
    ]);
  });

  it("returns null for something that isn't the dataset", () => {
    expect(parseWebSeriesDataset("no dict here")).toBeNull();
    expect(parseWebSeriesDataset("data = { broken")).toBeNull();
  });

  it("only keeps series with a known title and year", async () => {
    const source = SHOW_SOURCES.find((s) => s.key === "web-series-quotes")!;
    const fetch: FetchLike = vi.fn(async () => new Response(dataset, { status: 200 }));
    const result = await source.fetch({ fetch });
    expect(result.ok && result.data.map((batch) => [batch.title, batch.year, batch.finds.length])).toEqual([["Dark", 2017, 2]]);
    expect(WEB_SERIES_TITLES.unknown_show).toBeUndefined();
  });
});

describe("single-show quote APIs", () => {
  it("map { quote, author } items to finds and drop empty ones", async () => {
    const source = SHOW_SOURCES.find((s) => s.key === "stranger-things-quotes")!;
    const fetch: FetchLike = vi.fn(async () =>
      jsonResponse([
        { quote: " A made-up line ", author: "Test Kid" },
        { quote: "", author: "Nobody" },
      ]),
    );
    const result = await source.fetch({ fetch });
    expect(result.ok && result.data[0]?.finds).toEqual([{ text: "A made-up line", character: "Test Kid" }]);
  });

  it("report a failure instead of throwing", async () => {
    const source = SHOW_SOURCES.find((s) => s.key === "lucifer-quotes")!;
    const fetch: FetchLike = vi.fn(async () => new Response("down", { status: 503 }));
    await expect(source.fetch({ fetch })).resolves.toEqual({ ok: false, reason: "http", status: 503 });
  });
});

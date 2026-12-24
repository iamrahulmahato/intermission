import JSON5 from "json5";
import { z } from "zod";
import { fail, requestJson, type ApiResult, type RequestOptions } from "@/lib/media/http";
import type { QuoteSource } from "@/lib/quotes/schema";
import type { QuoteType } from "@/lib/quotes/types";
import type { RawFind } from "./build";
import { userAgent } from "./sources";

/** One title's quotes from a source that serves a whole show at once. */
export type ShowBatch = {
  title: string;
  year: number;
  type: QuoteType;
  source: QuoteSource;
  finds: RawFind[];
};

export type ShowSource = {
  /** Stable key, used to remember what was fetched. */
  key: string;
  label: string;
  fetch: (options?: RequestOptions) => Promise<ApiResult<ShowBatch[]>>;
};

const AuthorQuotes = z.array(z.object({ quote: z.string(), author: z.string().catch("") }).loose());

function toFinds(items: readonly { quote: string; author: string }[]): RawFind[] {
  return items
    .map((item) => ({ text: item.quote.trim(), character: item.author.trim() }))
    .filter((find) => find.text.length > 0);
}

/** shadowoff09's quote APIs all share the same shape: GET /api/quotes/{count}. */
function authorQuotesApi(spec: { key: string; label: string; base: string; repo: string; title: string; year: number }): ShowSource {
  return {
    key: spec.key,
    label: spec.label,
    async fetch(options) {
      const result = await requestJson(`${spec.base}/api/quotes/500`, { headers: { accept: "application/json", "user-agent": userAgent() } }, options);
      if (!result.ok) return result;
      const parsed = AuthorQuotes.safeParse(result.data);
      if (!parsed.success) return fail("bad-response");
      return {
        ok: true,
        data: [
          {
            title: spec.title,
            year: spec.year,
            type: "series",
            source: { name: spec.label, url: spec.repo, license: null },
            finds: toFinds(parsed.data),
          },
        ],
      };
    },
  };
}

const ronSwanson: ShowSource = {
  key: "ron-swanson",
  label: "Ron Swanson Quotes API",
  async fetch(options) {
    const result = await requestJson(
      "https://ron-swanson-quotes.herokuapp.com/v2/quotes/500",
      { headers: { accept: "application/json", "user-agent": userAgent() } },
      options,
    );
    if (!result.ok) return result;
    const parsed = z.array(z.string()).safeParse(result.data);
    if (!parsed.success) return fail("bad-response");
    return {
      ok: true,
      data: [
        {
          title: "Parks and Recreation",
          year: 2009,
          type: "series",
          source: { name: "Ron Swanson Quotes API", url: "https://github.com/jamesseanwright/ron-swanson-quotes", license: null },
          finds: parsed.data.map((text) => ({ text: text.trim(), character: "Ron Swanson" })).filter((find) => find.text),
        },
      ],
    };
  },
};

/** The dataset behind the Web Series Quotes API, keyed by series. Titles and years for TMDB matching. */
export const WEB_SERIES_TITLES: Record<string, { title: string; year: number }> = {
  "1899": { title: "1899", year: 2022 },
  breaking_bad: { title: "Breaking Bad", year: 2008 },
  dark: { title: "Dark", year: 2017 },
  game_of_thrones: { title: "Game of Thrones", year: 2011 },
  money_heist: { title: "Money Heist", year: 2017 },
  young_sheldon: { title: "Young Sheldon", year: 2017 },
  "13_reasons_why": { title: "13 Reasons Why", year: 2017 },
  better_call_saul: { title: "Better Call Saul", year: 2015 },
  chernobyl: { title: "Chernobyl", year: 2019 },
  euphoria: { title: "Euphoria", year: 2019 },
  locke_und_key: { title: "Locke & Key", year: 2020 },
  loki: { title: "Loki", year: 2021 },
  modern_family: { title: "Modern Family", year: 2009 },
  moon_knight: { title: "Moon Knight", year: 2022 },
  narcos_mexico: { title: "Narcos: Mexico", year: 2018 },
  narcos: { title: "Narcos", year: 2015 },
  never_have_i_ever: { title: "Never Have I Ever", year: 2020 },
  orange_is_the_new_black: { title: "Orange Is the New Black", year: 2013 },
  ozark: { title: "Ozark", year: 2017 },
  peaky_blinders: { title: "Peaky Blinders", year: 2013 },
  rick_and_morty: { title: "Rick and Morty", year: 2013 },
  sex_education: { title: "Sex Education", year: 2019 },
  squid_game: { title: "Squid Game", year: 2021 },
  stranger_things: { title: "Stranger Things", year: 2016 },
  ted_lasso: { title: "Ted Lasso", year: 2020 },
  the_boys: { title: "The Boys", year: 2019 },
  the_falcon_and_the_winter_soldier: { title: "The Falcon and the Winter Soldier", year: 2021 },
  the_last_of_us: { title: "The Last of Us", year: 2023 },
  the_mandalorian: { title: "The Mandalorian", year: 2019 },
  the_umbrella_academy: { title: "The Umbrella Academy", year: 2019 },
  wandavision: { title: "WandaVision", year: 2021 },
  wednesday_addams: { title: "Wednesday", year: 2022 },
  what_if: { title: "What If...?", year: 2021 },
  how_i_met_your_mother: { title: "How I Met Your Mother", year: 2005 },
};

const DATASET_URL = "https://raw.githubusercontent.com/yogeshwaran01/web-series-quotes/main/data.py";
const DATASET_REPO = "https://github.com/yogeshwaran01/web-series-quotes";

/** Reads the Python dict literal (`data = { ... }`) that the dataset is stored in. */
export function parseWebSeriesDataset(source: string): Record<string, { quote: string; author: string }[]> | null {
  const start = source.indexOf("{");
  if (start < 0) return null;
  const literal = source
    .slice(start)
    .replace(/\bNone\b/g, "null")
    .replace(/\bTrue\b/g, "true")
    .replace(/\bFalse\b/g, "false");
  let parsed: unknown;
  try {
    parsed = JSON5.parse(literal);
  } catch {
    return null;
  }
  const shape = z.record(z.string(), z.array(z.unknown()));
  const result = shape.safeParse(parsed);
  if (!result.success) return null;
  return Object.fromEntries(
    Object.entries(result.data).map(([key, list]) => [
      key,
      list.flatMap((item) => {
        const quote = z.object({ quote: z.string(), author: z.string().catch("") }).loose().safeParse(item);
        return quote.success ? [{ quote: quote.data.quote, author: quote.data.author }] : [];
      }),
    ]),
  );
}

const webSeries: ShowSource = {
  key: "web-series-quotes",
  label: "Web Series Quotes",
  async fetch(options) {
    const doFetch = options?.fetch ?? fetch;
    let text: string;
    try {
      const response = await doFetch(DATASET_URL, {
        headers: { "user-agent": userAgent() },
        signal: AbortSignal.timeout(options?.timeoutMs ?? 30_000),
      });
      if (!response.ok) return fail("http", response.status);
      text = await response.text();
    } catch {
      return fail("network");
    }
    const dataset = parseWebSeriesDataset(text);
    if (!dataset) return fail("bad-response");
    const batches = Object.entries(dataset).flatMap(([key, items]): ShowBatch[] => {
      const known = WEB_SERIES_TITLES[key];
      if (!known) return [];
      return [
        {
          title: known.title,
          year: known.year,
          type: "series",
          source: { name: "Web Series Quotes", url: DATASET_REPO, license: null },
          finds: toFinds(items),
        },
      ];
    });
    return { ok: true, data: batches };
  },
};

export const SHOW_SOURCES: readonly ShowSource[] = [
  authorQuotesApi({
    key: "lucifer-quotes",
    label: "Lucifer Quotes API",
    base: "https://lucifer-quotes.vercel.app",
    repo: "https://github.com/shadowoff09/lucifer-quotes",
    title: "Lucifer",
    year: 2016,
  }),
  authorQuotesApi({
    key: "stranger-things-quotes",
    label: "Stranger Things Quotes API",
    base: "https://strangerthings-quotes.vercel.app",
    repo: "https://github.com/shadowoff09/strangerthings-quotes",
    title: "Stranger Things",
    year: 2016,
  }),
  authorQuotesApi({
    key: "bcs-quotes",
    label: "Better Call Saul Quotes API",
    base: "https://bcs-quotes.vercel.app",
    repo: "https://github.com/shadowoff09/bcs-quotes",
    title: "Better Call Saul",
    year: 2015,
  }),
  ronSwanson,
  webSeries,
];

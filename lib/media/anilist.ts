import { z } from "zod";
import { normalizeForCompare } from "@/lib/quotes/ids";
import { fail, requestJson, type ApiResult, type RequestOptions } from "./http";

const ENDPOINT = "https://graphql.anilist.co";

const FIELDS = `
  id
  title { romaji english native }
  synonyms
  startDate { year }
  seasonYear
  format
  bannerImage
  coverImage { extraLarge large color }
`;

const BY_ID = `query ($id: Int) { Media(id: $id, type: ANIME) { ${FIELDS} } }`;
const SEARCH = `query ($search: String) {
  Page(perPage: 8) { media(search: $search, type: ANIME, sort: SEARCH_MATCH) { ${FIELDS} } }
}`;

const nullableString = z.string().nullish().catch(null);

const MediaSchema = z.object({
  id: z.number(),
  title: z
    .object({ romaji: nullableString, english: nullableString, native: nullableString })
    .catch({ romaji: null, english: null, native: null }),
  synonyms: z.array(z.string()).nullish().catch([]),
  startDate: z.object({ year: z.number().nullish().catch(null) }).nullish().catch(null),
  seasonYear: z.number().nullish().catch(null),
  format: nullableString,
  bannerImage: nullableString,
  coverImage: z
    .object({ extraLarge: nullableString, large: nullableString, color: nullableString })
    .nullish()
    .catch(null),
});

const ByIdSchema = z.object({ data: z.object({ Media: MediaSchema.nullable() }) });
const SearchSchema = z.object({
  data: z.object({ Page: z.object({ media: z.array(z.unknown()).catch([]) }) }),
});

export type AniListMedia = {
  id: number;
  titles: string[];
  year: number | null;
  format: string | null;
  banner: string | null;
  cover: string | null;
  color: string | null;
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function toMedia(raw: z.output<typeof MediaSchema>): AniListMedia {
  const titles = [raw.title.english, raw.title.romaji, raw.title.native, ...(raw.synonyms ?? [])]
    .filter((title): title is string => Boolean(title?.trim()));
  const color = raw.coverImage?.color ?? null;
  return {
    id: raw.id,
    titles,
    year: raw.seasonYear ?? raw.startDate?.year ?? null,
    format: raw.format ?? null,
    banner: raw.bannerImage ?? null,
    cover: raw.coverImage?.extraLarge ?? raw.coverImage?.large ?? null,
    color: color && HEX_COLOR.test(color) ? color : null,
  };
}

async function query(
  body: { query: string; variables: Record<string, unknown> },
  options: RequestOptions,
): Promise<ApiResult<unknown>> {
  return requestJson(
    ENDPOINT,
    {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    },
    options,
  );
}

export async function fetchAniListById(
  id: number,
  options: RequestOptions = {},
): Promise<ApiResult<AniListMedia>> {
  const result = await query({ query: BY_ID, variables: { id } }, options);
  if (!result.ok) return result;
  const parsed = ByIdSchema.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  if (!parsed.data.data.Media) return fail("not-found");
  return { ok: true, data: toMedia(parsed.data.data.Media) };
}

export async function searchAniList(
  search: string,
  options: RequestOptions = {},
): Promise<ApiResult<AniListMedia[]>> {
  const result = await query({ query: SEARCH, variables: { search } }, options);
  if (!result.ok) return result;
  const parsed = SearchSchema.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  const media = parsed.data.data.Page.media.flatMap((value) => {
    const item = MediaSchema.safeParse(value);
    return item.success ? [toMedia(item.data)] : [];
  });
  return { ok: true, data: media };
}

/** An exact (normalized) title match on any known title, within a year when the year is known. */
export function pickAniListMatch(
  results: readonly AniListMedia[],
  title: string,
  year: number | null,
): AniListMedia | null {
  const wanted = normalizeForCompare(title);
  const matches = results.filter(
    (media) =>
      media.titles.some((candidate) => normalizeForCompare(candidate) === wanted) &&
      (year === null || media.year === null || Math.abs(media.year - year) <= 1),
  );
  return matches.find((media) => media.year === year) ?? matches[0] ?? null;
}

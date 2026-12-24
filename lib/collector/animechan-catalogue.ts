import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { DATA_FILES } from "@/lib/data-files";
import { writeJsonFile } from "@/lib/dev/json-files";
import { fail, requestJson, type ApiResult } from "@/lib/media/http";
import { normalizeForCompare } from "@/lib/quotes/ids";
import { ANIMECHAN_BASE, animechanHourlyLimit, userAgent } from "./sources";
import { rateWindow, updateState } from "./state";

/** Animechan's list of anime (names and quote counts only, no quotes). */
export type CatalogueEntry = { id: number; name: string; altName: string | null; quoteCount: number };

const CATALOGUE_PATH = join(DATA_FILES.dir, "animechan-catalogue.json");

const PageSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      altName: z.string().nullish().catch(null),
      quoteCount: z.number().catch(0),
    }),
  ),
  meta: z.object({ totalPages: z.number() }),
});

export async function fetchCataloguePage(page: number): Promise<ApiResult<{ entries: CatalogueEntry[]; totalPages: number }>> {
  const key = process.env.ANIMECHAN_API_KEY?.trim();
  const headers: Record<string, string> = { accept: "application/json", "user-agent": userAgent() };
  if (key) headers.Authorization = `Bearer ${key}`;
  const result = await requestJson(`${ANIMECHAN_BASE}/anime?page=${page}`, { headers });
  if (!result.ok) return result;
  const parsed = PageSchema.safeParse(result.data);
  if (!parsed.success) return fail("bad-response");
  return {
    ok: true,
    data: {
      entries: parsed.data.data.map((a) => ({ id: a.id, name: a.name, altName: a.altName ?? null, quoteCount: a.quoteCount })),
      totalPages: parsed.data.meta.totalPages,
    },
  };
}

export async function readCatalogue(): Promise<CatalogueEntry[] | null> {
  try {
    return JSON.parse(await readFile(CATALOGUE_PATH, "utf8")) as CatalogueEntry[];
  } catch {
    return null;
  }
}

export function writeCatalogue(entries: CatalogueEntry[]): Promise<void> {
  return writeJsonFile(CATALOGUE_PATH, entries);
}

type DownloadResult =
  | { status: "saved"; entries: CatalogueEntry[] }
  | { status: "blocked"; until: Date }
  | { status: "failed"; reason: string };

/** Downloads every catalogue page, taking each request from the shared hourly budget. */
export async function downloadCatalogue(): Promise<DownloadResult> {
  const entries: CatalogueEntry[] = [];
  for (let page = 1, total = 1; page <= total; page++) {
    let blockedUntil: Date | null = null;
    await updateState((state) => {
      const window = rateWindow(state.animechanRequests, animechanHourlyLimit(), new Date());
      state.animechanRequests = window.recent;
      if (window.remaining === 0) blockedUntil = window.nextFreeAt;
      else state.animechanRequests.push(new Date().toISOString());
    });
    if (blockedUntil) return { status: "blocked", until: blockedUntil };
    const result = await fetchCataloguePage(page);
    if (!result.ok) return { status: "failed", reason: result.reason };
    entries.push(...result.data.entries);
    total = result.data.totalPages;
  }
  await writeCatalogue(entries);
  return { status: "saved", entries };
}

/**
 * The catalogue entry for a title, matching its name or alternative name
 * against every name we know (the list title, a "query", AniList's titles).
 */
export function findInCatalogue(catalogue: readonly CatalogueEntry[], names: readonly string[]): CatalogueEntry | null {
  const wanted = new Set(names.map(normalizeForCompare).filter(Boolean));
  return (
    catalogue.find(
      (entry) =>
        entry.quoteCount > 0 &&
        (wanted.has(normalizeForCompare(entry.name)) || (entry.altName !== null && wanted.has(normalizeForCompare(entry.altName)))),
    ) ?? null
  );
}

import { z } from "zod";
import { DATA_FILES } from "@/lib/data-files";
import { readJsonFile, withFileLock, writeJsonFile } from "@/lib/dev/json-files";

/**
 * What the collector remembers between runs. It holds titles, timestamps and
 * text fingerprints (hashes), never quote text.
 */
const StateSchema = z.object({
  version: z.literal(1),
  fetched: z
    .record(
      z.string(),
      z.object({ title: z.string(), source: z.string(), at: z.string(), saved: z.number() }),
    )
    .catch({}),
  rejected: z.array(z.string()).catch([]),
  animechanRequests: z.array(z.string()).catch([]),
});

export type CollectorState = z.infer<typeof StateSchema>;

export const EMPTY_STATE: CollectorState = { version: 1, fetched: {}, rejected: [], animechanRequests: [] };

export async function readState(path: string = DATA_FILES.collectorState): Promise<CollectorState> {
  const raw = await readJsonFile(path, "data/collector-state.json", EMPTY_STATE);
  const parsed = StateSchema.safeParse(raw);
  return parsed.success ? parsed.data : structuredClone(EMPTY_STATE);
}

export async function writeState(state: CollectorState, path: string = DATA_FILES.collectorState): Promise<void> {
  await writeJsonFile(path, state);
}

/** Read-modify-write of the state under the shared data lock. */
export function updateState(change: (state: CollectorState) => void): Promise<CollectorState> {
  return withFileLock(async () => {
    const state = await readState();
    change(state);
    await writeState(state);
    return state;
  });
}

export function fetchedKey(source: string, title: string): string {
  return `${source}:${title.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

const HOUR_MS = 60 * 60 * 1000;

/** A rolling one-hour window: how many requests are left, and when the next slot frees up. */
export function rateWindow(timestamps: readonly string[], limit: number, now: Date) {
  const recent = timestamps
    .map((value) => new Date(value).getTime())
    .filter((time) => Number.isFinite(time) && now.getTime() - time < HOUR_MS)
    .sort((a, b) => a - b);
  const remaining = Math.max(0, limit - recent.length);
  const nextFreeAt = remaining > 0 || recent.length === 0 ? now : new Date(recent[0]! + HOUR_MS);
  return { recent: recent.map((time) => new Date(time).toISOString()), remaining, nextFreeAt };
}

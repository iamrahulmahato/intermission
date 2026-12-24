import { slugify, textFingerprint } from "@/lib/quotes/ids";
import type { QuoteSource, QuoteType } from "@/lib/quotes/schema";
import type { Candidate } from "./candidate-schema";

export type RawFind = { text: string; character: string; screenshot?: string };

export type BuildInput = {
  finds: readonly RawFind[];
  title: string;
  year: number | null;
  type: QuoteType | null;
  anilistId: number | null;
  source: QuoteSource;
  /** Fingerprints already in quotes.json, candidates.json, or rejected before. */
  known: ReadonlySet<string>;
  now: Date;
  /** File name of the owner's screenshot the text was read from, if any. */
  screenshot?: string;
};

export type BuildResult = { candidates: Candidate[]; duplicates: number };

/** Turns raw finds into candidates, skipping anything already known or repeated in the batch. */
export function buildCandidates(input: BuildInput): BuildResult {
  const seen = new Set(input.known);
  const candidates: Candidate[] = [];
  let duplicates = 0;
  const titlePart = slugify(input.title).slice(0, 40).replace(/-+$/, "") || "title";

  for (const find of input.finds) {
    const text = find.text.trim();
    if (!text) continue;
    const fingerprint = textFingerprint(text);
    if (seen.has(fingerprint)) {
      duplicates++;
      continue;
    }
    seen.add(fingerprint);
    candidates.push({
      id: `c-${titlePart}-${fingerprint}`,
      text,
      character: find.character.trim(),
      title: input.title.trim(),
      year: input.year,
      type: input.type,
      tmdb: null,
      anilistId: input.anilistId,
      moods: [],
      context: "",
      spoiler: false,
      translation: null,
      backdropPath: null,
      verified: false,
      source: input.source,
      collectedAt: input.now.toISOString(),
      ...((find.screenshot ?? input.screenshot) ? { screenshot: find.screenshot ?? input.screenshot } : {}),
    });
  }

  return { candidates, duplicates };
}

export function fingerprintsOf(items: readonly { text: string }[]): string[] {
  return items.map((item) => textFingerprint(item.text));
}

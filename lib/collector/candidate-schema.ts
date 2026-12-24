import { z } from "zod";
import { MOOD_SLUGS } from "@/lib/moods";
import { QUOTE_TYPES, SourceSchema, TmdbRefSchema } from "@/lib/quotes/schema";

/**
 * A quote the collector found but nobody has reviewed yet. Same shape as a
 * quote, except some fields may still be unknown (year, type, character).
 */
export const CandidateSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  text: z.string().trim().min(1),
  character: z.string().trim(),
  title: z.string().trim().min(1),
  year: z.int().min(1888).max(2100).nullable(),
  type: z.enum(QUOTE_TYPES).nullable(),
  tmdb: TmdbRefSchema.nullable(),
  anilistId: z.int().positive().nullable(),
  moods: z.array(z.enum(MOOD_SLUGS)),
  context: z.string().max(200),
  spoiler: z.boolean(),
  translation: z.enum(["sub", "dub"]).nullable(),
  backdropPath: z.string().nullable(),
  verified: z.literal(false),
  source: SourceSchema,
  collectedAt: z.iso.datetime(),
  /** Set when the text was read (by OCR) from one of the owner's screenshots. */
  screenshot: z.string().min(1).optional(),
  /** Further screenshots joined into this candidate, in order. */
  moreScreenshots: z.array(z.string().min(1)).optional(),
});

export type Candidate = z.infer<typeof CandidateSchema>;

/** Keeps valid candidates and counts the ones that aren't, without ever printing their text. */
export function parseCandidates(raw: unknown[]): { candidates: Candidate[]; invalid: number } {
  const candidates: Candidate[] = [];
  let invalid = 0;
  for (const value of raw) {
    const parsed = CandidateSchema.safeParse(value);
    if (parsed.success) candidates.push(parsed.data);
    else invalid++;
  }
  return { candidates, invalid };
}

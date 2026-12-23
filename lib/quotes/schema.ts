import { z } from "zod";
import { MOOD_SLUGS } from "@/lib/moods";

export const QUOTE_TYPES = ["movie", "series", "anime"] as const;
export type QuoteType = (typeof QUOTE_TYPES)[number];

export const TYPE_LABELS: Record<QuoteType, string> = {
  movie: "Movie",
  series: "Series",
  anime: "Anime",
};

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TMDB_FILE_PATH = /^\/[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/;

export const TmdbRefSchema = z.strictObject({
  id: z.int().positive(),
  mediaType: z.enum(["movie", "tv"]),
});
export type TmdbRef = z.infer<typeof TmdbRefSchema>;

export const SourceSchema = z.strictObject({
  name: z.string().trim().min(1, "source name is empty"),
  url: z.url().nullable(),
  license: z.string().trim().min(1).nullable(),
});
export type QuoteSource = z.infer<typeof SourceSchema>;

const quoteFields = {
  id: z
    .string()
    .regex(
      KEBAB_CASE,
      "must be kebab-case (lowercase letters, numbers, single hyphens)",
    ),
  text: z.string().trim().min(1, "is empty"),
  character: z.string().trim().min(1, "is empty"),
  title: z.string().trim().min(1, "is empty"),
  year: z.int().min(1888).max(2100),
  type: z.enum(QUOTE_TYPES),
  tmdb: TmdbRefSchema.nullable(),
  anilistId: z.int().positive().nullable(),
  moods: z
    .array(z.enum(MOOD_SLUGS))
    .min(1, "needs at least one mood")
    .refine((moods) => new Set(moods).size === moods.length, {
      message: "has the same mood twice",
    }),
  context: z.string().trim().max(200, "is longer than 200 characters"),
  spoiler: z.boolean(),
  translation: z.enum(["sub", "dub"]).nullable(),
  backdropPath: z
    .string()
    .regex(TMDB_FILE_PATH, 'must look like "/abc123.jpg"')
    .nullable(),
  verified: z.boolean(),
  source: SourceSchema.optional(),
};

/** Rules that involve more than one field. */
function checkCrossFieldRules(
  quote: {
    type: QuoteType;
    translation: "sub" | "dub" | null;
    tmdb: TmdbRef | null;
  },
  ctx: z.RefinementCtx,
) {
  if (quote.type === "anime" && quote.translation === null) {
    ctx.addIssue({
      code: "custom",
      path: ["translation"],
      message: 'is required for anime: use "sub" or "dub"',
    });
  }
  if (quote.tmdb && quote.type === "movie" && quote.tmdb.mediaType !== "movie") {
    ctx.addIssue({
      code: "custom",
      path: ["tmdb", "mediaType"],
      message: 'must be "movie" when type is "movie"',
    });
  }
  if (quote.tmdb && quote.type === "series" && quote.tmdb.mediaType !== "tv") {
    ctx.addIssue({
      code: "custom",
      path: ["tmdb", "mediaType"],
      message: 'must be "tv" when type is "series"',
    });
  }
}

export const QuoteSchema = z
  .strictObject(quoteFields)
  .superRefine(checkCrossFieldRules);

export type Quote = z.infer<typeof QuoteSchema>;

import { z } from "zod";
import { MOOD_SLUGS } from "@/lib/moods";
import { QUOTE_TYPES, SourceSchema, TmdbRefSchema } from "@/lib/quotes/schema";

/** What the owner submits from /dev/add or /dev/review, before an id is assigned. */
export const QuoteInputSchema = z.strictObject({
  text: z.string().trim().min(1, "Type the quote."),
  character: z.string().trim().min(1, "Add the character who says it."),
  title: z.string().trim().min(1, "Pick or type the title."),
  year: z.int("Add the year.").min(1888).max(2100),
  type: z.enum(QUOTE_TYPES),
  tmdb: TmdbRefSchema.nullable(),
  anilistId: z.int().positive().nullable(),
  moods: z.array(z.enum(MOOD_SLUGS)).min(1, "Pick at least one mood."),
  context: z.string().trim().max(200, "Keep the context under 200 characters."),
  spoiler: z.boolean(),
  translation: z.enum(["sub", "dub"]).nullable(),
  backdropPath: z
    .string()
    .regex(/^\/[A-Za-z0-9_-]+\.(?:jpe?g|png|webp)$/)
    .nullable(),
});

export type QuoteInput = z.infer<typeof QuoteInputSchema>;

export const ApproveInputSchema = z.strictObject({
  candidateId: z.string().min(1),
  quote: QuoteInputSchema,
  wordingChecked: z.boolean(),
  source: SourceSchema.nullable(),
});

export type ApproveInput = z.infer<typeof ApproveInputSchema>;

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** Readable messages for the form. Zod never echoes input values, so no text leaks into logs. */
export function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 6)
    .map((issue) => {
      // Our own messages are full sentences; Zod's defaults get the field name in front.
      if (issue.message.endsWith(".")) return issue.message;
      const field = issue.path.join(".");
      return field ? `${field}: ${issue.message}.` : `${issue.message}.`;
    })
    .join(" ");
}

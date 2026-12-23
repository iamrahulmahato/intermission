import type { MoodSlug } from "@/lib/moods";
import type { TmdbRef } from "@/lib/quotes/schema";
import type { QuoteType } from "@/lib/quotes/types";

/** The editable state behind the /dev/add and /dev/review forms. */
export type QuoteDraft = {
  text: string;
  character: string;
  title: string;
  year: string;
  type: QuoteType;
  tmdb: TmdbRef | null;
  anilistId: number | null;
  moods: MoodSlug[];
  context: string;
  spoiler: boolean;
  translation: "sub" | "dub" | null;
  backdropPath: string | null;
};

export const EMPTY_DRAFT: QuoteDraft = {
  text: "",
  character: "",
  title: "",
  year: "",
  type: "movie",
  tmdb: null,
  anilistId: null,
  moods: [],
  context: "",
  spoiler: false,
  translation: null,
  backdropPath: null,
};

/** Shape the server action expects. Validation happens on the server with Zod. */
export function draftToInput(draft: QuoteDraft) {
  return {
    text: draft.text.trim(),
    character: draft.character.trim(),
    title: draft.title.trim(),
    year: Number(draft.year),
    type: draft.type,
    tmdb: draft.tmdb,
    anilistId: draft.anilistId,
    moods: draft.moods,
    context: draft.context.trim(),
    spoiler: draft.spoiler,
    translation: draft.translation,
    backdropPath: draft.backdropPath,
  };
}

export const inputClass =
  "w-full rounded-xl border border-line bg-ink px-3 py-2.5 text-bone placeholder:text-bone-faint focus:border-amber/60 focus:outline-none focus-visible:outline-2 focus-visible:outline-amber";

export const labelClass = "slate mb-1.5 block text-bone-dim";

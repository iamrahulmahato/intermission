"use server";

import { pickAniListMatch, searchAniList } from "@/lib/media/anilist";
import { describeFailure } from "@/lib/media/http";
import { fetchTmdbTitle, searchTmdb, type TmdbSearchResult } from "@/lib/media/tmdb";
import { assertDevTools } from "@/lib/dev/guard";
import {
  ApproveInputSchema,
  QuoteInputSchema,
  describeIssues,
  type ActionResult,
  type QuoteInput,
} from "@/lib/dev/quote-input";
import { addQuote, approveCandidate, joinCandidates, rejectCandidate } from "@/lib/dev/quotes-file";
import type { TmdbRef } from "@/lib/quotes/schema";

function token(): string | undefined {
  return process.env.TMDB_READ_TOKEN?.trim() || undefined;
}

function failure(error: unknown): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
}

function missingTranslation(quote: QuoteInput): { ok: false; error: string } | null {
  return quote.type === "anime" && quote.translation === null
    ? { ok: false, error: "Anime quotes need English sub or English dub." }
    : null;
}

export async function searchTitlesAction(query: unknown): Promise<ActionResult<TmdbSearchResult[]>> {
  assertDevTools();
  if (typeof query !== "string" || query.trim().length < 2) return { ok: true, data: [] };
  const result = await searchTmdb(query.slice(0, 120), { mediaType: "multi" }, token());
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.reason === "missing-token"
          ? "TMDB_READ_TOKEN isn't set in .env.local, so search is off. You can still type the title and year."
          : `TMDB search failed: ${describeFailure(result)}.`,
    };
  }
  return { ok: true, data: result.data.slice(0, 12) };
}

export type BackdropOption = { path: string; width: number; language: string | null };

export async function backdropsAction(ref: TmdbRef): Promise<ActionResult<BackdropOption[]>> {
  assertDevTools();
  const result = await fetchTmdbTitle(ref, token());
  if (!result.ok) return { ok: false, error: `Couldn't load stills: ${describeFailure(result)}.` };
  return {
    ok: true,
    data: result.data.backdrops.slice(0, 18).map((image) => ({
      path: image.file_path,
      width: image.width,
      language: image.iso_639_1 ?? null,
    })),
  };
}

export async function findAniListAction(
  title: string,
  year: number | null,
): Promise<ActionResult<{ id: number; color: string | null; cover: string | null } | null>> {
  assertDevTools();
  const result = await searchAniList(title.slice(0, 120));
  if (!result.ok) return { ok: false, error: `AniList search failed: ${describeFailure(result)}.` };
  const match = pickAniListMatch(result.data, title, year);
  return { ok: true, data: match ? { id: match.id, color: match.color, cover: match.cover } : null };
}

export async function addQuoteAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  assertDevTools();
  const parsed = QuoteInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: describeIssues(parsed.error) };
  const missing = missingTranslation(parsed.data);
  if (missing) return missing;
  try {
    return { ok: true, data: { id: await addQuote(parsed.data) } };
  } catch (error) {
    return failure(error);
  }
}

export async function approveCandidateAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  assertDevTools();
  const parsed = ApproveInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: describeIssues(parsed.error) };
  const { candidateId, quote, wordingChecked, source } = parsed.data;
  const missing = missingTranslation(quote);
  if (missing) return missing;
  try {
    return { ok: true, data: { id: await approveCandidate(candidateId, quote, wordingChecked, source) } };
  } catch (error) {
    return failure(error);
  }
}

export async function rejectCandidateAction(candidateId: unknown): Promise<ActionResult> {
  assertDevTools();
  if (typeof candidateId !== "string" || !candidateId) return { ok: false, error: "Missing candidate id." };
  try {
    await rejectCandidate(candidateId);
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

export async function joinCandidatesAction(firstId: unknown, secondId: unknown, text: unknown): Promise<ActionResult> {
  assertDevTools();
  if (typeof firstId !== "string" || typeof secondId !== "string" || firstId === secondId) {
    return { ok: false, error: "Pick two different candidates." };
  }
  if (typeof text !== "string" || !text.trim() || text.length > 2000) return { ok: false, error: "The joined text is empty or too long." };
  try {
    await joinCandidates(firstId, secondId, text);
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

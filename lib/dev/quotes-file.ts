import "server-only";
import { parseCandidates, type Candidate } from "@/lib/collector/candidate-schema";
import { readState, writeState } from "@/lib/collector/state";
import { DATA_FILES } from "@/lib/data-files";
import { makeQuoteId, textFingerprint } from "@/lib/quotes/ids";
import { findQuoteProblems, formatProblems } from "@/lib/quotes/parse";
import { QuoteSchema, type Quote, type QuoteSource } from "@/lib/quotes/schema";
import { readJsonArray, withFileLock, writeJsonFile } from "./json-files";
import type { QuoteInput } from "./quote-input";

async function readQuotesFile(): Promise<unknown[]> {
  const raw = await readJsonArray(DATA_FILES.quotes, "data/quotes.json");
  const { problems } = findQuoteProblems(raw);
  if (problems.length > 0) {
    // Refuse to append to a broken file; the message names entries, never text.
    throw new Error(formatProblems(problems, "data/quotes.json"));
  }
  return raw;
}

function existingQuoteIds(raw: readonly unknown[]): Set<string> {
  return new Set(raw.map((entry) => (entry as { id?: string }).id).filter((id): id is string => typeof id === "string"));
}

function findDuplicate(raw: readonly unknown[], text: string): string | null {
  const fingerprint = textFingerprint(text);
  for (const entry of raw) {
    const quote = entry as { id?: unknown; text?: unknown };
    if (typeof quote.text === "string" && textFingerprint(quote.text) === fingerprint) {
      return typeof quote.id === "string" ? quote.id : "an existing entry";
    }
  }
  return null;
}

/** Builds, validates and appends a quote. Returns the new id. */
async function appendQuote(input: QuoteInput, verified: boolean, source: QuoteSource | null): Promise<string> {
  const raw = await readQuotesFile();
  const duplicate = findDuplicate(raw, input.text);
  if (duplicate) throw new Error(`This quote is already on the site (id "${duplicate}").`);

  const id = makeQuoteId(input, existingQuoteIds(raw));
  const quote: Quote = QuoteSchema.parse({
    id,
    ...input,
    verified,
    ...(source ? { source } : {}),
  });
  await writeJsonFile(DATA_FILES.quotes, [...raw, quote]);
  return id;
}

export function addQuote(input: QuoteInput): Promise<string> {
  return withFileLock(() => appendQuote(input, true, null));
}

export async function readCandidates(): Promise<Candidate[]> {
  const raw = await readJsonArray(DATA_FILES.candidates, "data/candidates.json");
  return parseCandidates(raw).candidates;
}

async function removeCandidate(candidateId: string): Promise<Candidate> {
  const raw = await readJsonArray(DATA_FILES.candidates, "data/candidates.json");
  const index = raw.findIndex((entry) => (entry as { id?: unknown }).id === candidateId);
  if (index < 0) throw new Error("That candidate is no longer in the list. Reload the page.");
  const parsed = parseCandidates([raw[index]]).candidates[0];
  if (!parsed) throw new Error("That candidate doesn't match the expected format.");
  await writeJsonFile(DATA_FILES.candidates, raw.filter((_, i) => i !== index));
  return parsed;
}

export function approveCandidate(
  candidateId: string,
  input: QuoteInput,
  wordingChecked: boolean,
  source: QuoteSource | null,
): Promise<string> {
  return withFileLock(async () => {
    const id = await appendQuote(input, wordingChecked, source);
    await removeCandidate(candidateId);
    return id;
  });
}

/**
 * Joins a screenshot candidate with the next one (a line split across two
 * subtitle frames). The first keeps the combined text the owner sees; the
 * second is removed without being remembered as rejected.
 */
export function joinCandidates(firstId: string, secondId: string, text: string): Promise<void> {
  return withFileLock(async () => {
    const raw = await readJsonArray(DATA_FILES.candidates, "data/candidates.json");
    const firstIndex = raw.findIndex((entry) => (entry as { id?: unknown }).id === firstId);
    const secondIndex = raw.findIndex((entry) => (entry as { id?: unknown }).id === secondId);
    if (firstIndex < 0 || secondIndex < 0) throw new Error("One of those candidates is no longer in the list. Reload the page.");
    const [first, second] = parseCandidates([raw[firstIndex], raw[secondIndex]]).candidates;
    if (!first || !second) throw new Error("Those candidates don't match the expected format.");
    if (first.title !== second.title) throw new Error("Only lines from the same title can be joined.");

    const joined: Candidate = {
      ...first,
      text: text.trim(),
      moreScreenshots: [
        ...(first.moreScreenshots ?? []),
        ...(second.screenshot ? [second.screenshot] : []),
        ...(second.moreScreenshots ?? []),
      ],
    };
    const next = raw.flatMap((entry, index) => (index === secondIndex ? [] : index === firstIndex ? [joined] : [entry]));
    await writeJsonFile(DATA_FILES.candidates, next);
  });
}

export function rejectCandidate(candidateId: string): Promise<void> {
  return withFileLock(async () => {
    const removed = await removeCandidate(candidateId);
    const state = await readState();
    const fingerprint = textFingerprint(removed.text);
    if (!state.rejected.includes(fingerprint)) state.rejected.push(fingerprint);
    await writeState(state);
  });
}

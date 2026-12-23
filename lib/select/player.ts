import type { QuoteType } from "@/lib/quotes/schema";

export type TypeFilter = "all" | QuoteType;
export const TYPE_FILTERS: readonly TypeFilter[] = ["all", "movie", "series", "anime"];

/**
 * Playback state for one mood, kept in sessionStorage.
 * `seen` covers every quote shown in this session, across filters, so no quote
 * repeats until the whole pool has been shown.
 */
export type PlayerState = {
  history: string[];
  index: number;
  seen: string[];
  ended: boolean;
  filter: TypeFilter;
};

export type Random = () => number;

export function initialPlayerState(openingId: string | null): PlayerState {
  return {
    history: openingId ? [openingId] : [],
    index: 0,
    seen: openingId ? [openingId] : [],
    ended: false,
    filter: "all",
  };
}

export function currentId(state: PlayerState): string | null {
  if (state.ended) return null;
  return state.history[state.index] ?? null;
}

/** Picks a random item that hasn't been seen yet, or null when every item has. */
export function pickUnseen(
  poolIds: readonly string[],
  seen: ReadonlySet<string>,
  random: Random,
): string | null {
  const unseen = poolIds.filter((id) => !seen.has(id));
  if (unseen.length === 0) return null;
  const index = Math.min(unseen.length - 1, Math.floor(random() * unseen.length));
  return unseen[index] ?? null;
}

function appendFresh(state: PlayerState, poolIds: readonly string[], random: Random): PlayerState {
  const seen = new Set(state.seen);
  const next = pickUnseen(poolIds, seen, random);
  if (!next) return { ...state, ended: true };
  const history = [...state.history.slice(0, state.index + 1), next];
  return {
    ...state,
    history,
    index: history.length - 1,
    seen: [...state.seen, next],
    ended: false,
  };
}

/** "Another one": step forward through history, then into unseen quotes, then the end card. */
export function goNext(state: PlayerState, poolIds: readonly string[], random: Random): PlayerState {
  if (state.ended) return state;
  const pool = new Set(poolIds);
  for (let i = state.index + 1; i < state.history.length; i++) {
    const id = state.history[i];
    if (id && pool.has(id)) return { ...state, index: i };
  }
  return appendFresh({ ...state, index: state.history.length - 1 }, poolIds, random);
}

export function goPrevious(state: PlayerState, poolIds: readonly string[]): PlayerState {
  const pool = new Set(poolIds);
  const start = state.ended ? state.history.length : state.index;
  for (let i = start - 1; i >= 0; i--) {
    const id = state.history[i];
    if (id && pool.has(id)) return { ...state, index: i, ended: false };
  }
  return state;
}

export function canGoPrevious(state: PlayerState, poolIds: readonly string[]): boolean {
  return goPrevious(state, poolIds) !== state;
}

/** Changing the filter keeps the current quote if it still fits, otherwise moves on. */
export function changeFilter(
  state: PlayerState,
  filter: TypeFilter,
  poolIds: readonly string[],
  random: Random,
): PlayerState {
  const next = { ...state, filter, ended: false };
  const current = state.history[state.index];
  if (current && poolIds.includes(current) && !state.ended) return next;
  return appendFresh(next, poolIds, random);
}

/** "Start over": forget what was seen and pick again, avoiding the last quote when possible. */
export function restart(state: PlayerState, poolIds: readonly string[], random: Random): PlayerState {
  const last = state.history[state.history.length - 1];
  const exclude = new Set(poolIds.length > 1 && last ? [last] : []);
  const next = pickUnseen(poolIds, exclude, random);
  if (!next) return { ...state, history: [], index: 0, seen: [], ended: false };
  return { ...state, history: [next], index: 0, seen: [next], ended: false };
}

export function remainingCount(state: PlayerState, poolIds: readonly string[]): number {
  const seen = new Set(state.seen);
  return poolIds.filter((id) => !seen.has(id)).length;
}

import { fnv1a } from "@/lib/quotes/ids";

const DAY_MS = 86_400_000;

/** Days since 1970-01-01 in UTC, so "today" is the same everywhere. */
export function utcDayNumber(date: Date): number {
  return Math.floor(date.getTime() / DAY_MS);
}

export function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** A step that is coprime with n, so stepping visits every index before repeating. */
function coprimeStep(n: number): number {
  const step = 7919 % n;
  return step > 0 && gcd(step, n) === 1 ? step : 1;
}

/**
 * Deterministic pick for a UTC day. Over any n consecutive days, each of the
 * n items is picked exactly once, so there are no back-to-back repeats.
 * `salt` gives each mood its own rotation.
 */
export function pickForDay<T extends { id: string }>(
  items: readonly T[],
  date: Date,
  salt = "",
): T | null {
  const n = items.length;
  if (n === 0) return null;

  const sorted = [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const offset = fnv1a(salt) % n;
  const day = utcDayNumber(date) % n;
  const index = (offset + day * coprimeStep(n)) % n;
  return sorted[index] ?? null;
}

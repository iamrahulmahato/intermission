/** Lowercase, ASCII-only, hyphen-separated. "Frieren: Beyond Journey's End" -> "frieren-beyond-journeys-end". */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function titleSlug(title: string, year: number): string {
  const base = slugify(title) || "untitled";
  return `${base}-${year}`;
}

/** 32-bit FNV-1a. Small, fast, and stable across runtimes. */
export function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Normalizes text so that tiny differences (case, quotes, spacing) don't defeat duplicate checks. */
export function normalizeForCompare(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[“”"‘’'`´]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function textFingerprint(text: string): string {
  return fnv1a(normalizeForCompare(text)).toString(36).padStart(7, "0");
}

/**
 * Builds an id from the title, year, character and a short hash of the text.
 * The id never contains words from the quote itself.
 */
export function makeQuoteId(
  parts: { title: string; year: number; character: string; text: string },
  taken: ReadonlySet<string>,
): string {
  const character = slugify(parts.character).split("-").slice(0, 3).join("-");
  const base = [titleSlug(parts.title, parts.year), character, textFingerprint(parts.text)]
    .filter(Boolean)
    .join("-")
    .slice(0, 100)
    .replace(/-+$/g, "");

  let id = base;
  let n = 2;
  while (taken.has(id)) id = `${base}-${n++}`;
  return id;
}

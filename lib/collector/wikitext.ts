/** Sections that never hold single-speaker quotes. */
const SKIPPED_SECTIONS =
  /^(dialogues?|taglines?|cast|voice cast|crew|credits|external links?|see also|about|quotes? about|references|notes|sources|trivia|misattributed|disputed|unsourced|production|reception|soundtrack)\b/i;

/** Generic headings: quotes under these belong to a sub-heading, not to a character. */
const GENERIC_SECTIONS = /^(quotes|characters|main characters|other characters|others|miscellaneous|various|season \d+|series \d+|part \d+|episode)/i;

export type WikiQuote = { character: string; text: string; section: string };

function stripTemplates(input: string): string {
  let output = input;
  for (let i = 0; i < 5 && output.includes("{{"); i++) {
    output = output.replace(/\{\{[^{}]*\}\}/g, "");
  }
  return output;
}

/** Turns a line of wikitext into plain text. */
export function cleanWikitext(input: string): string {
  let text = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/?(?:small|span|sup|sub|i|b|u|s|poem|center|div)[^>]*>/gi, "");
  text = stripTemplates(text)
    .replace(/\[\[(?:File|Image|Category):[^\]]*\]\]/gi, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/g, "$1")
    .replace(/\[https?:\/\/[^\]]+\]/g, "")
    .replace(/'''''|'''|''/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text;
}

function headingOf(line: string): { level: number; text: string } | null {
  const match = /^(={2,5})\s*(.+?)\s*\1\s*$/.exec(line);
  if (!match?.[1] || !match[2]) return null;
  return { level: match[1].length, text: cleanWikitext(match[2]) };
}

/** "'''Name''': words" at the start of a bullet means the speaker is named inline. */
function inlineSpeaker(raw: string): { speaker: string; rest: string } | null {
  const match = /^'''([^']{1,60})''':\s*(.+)$/.exec(raw);
  if (!match?.[1] || !match[2]) return null;
  return { speaker: cleanWikitext(match[1]), rest: match[2] };
}

export type ParseOptions = { minLength?: number; maxLength?: number };

/**
 * Pulls single-speaker quotes from a Wikiquote page: top-level bullets under a
 * character's heading. Dialogue, taglines, cast lists and notes are skipped.
 */
type Pending = { character: string; parts: string[]; section: string };

export function parseWikiquotePage(wikitext: string, options: ParseOptions = {}): WikiQuote[] {
  const minLength = options.minLength ?? 12;
  // Long speeches are kept: the owner can trim them to the exact part they want in /dev/review.
  const maxLength = options.maxLength ?? 1200;
  const headings: { level: number; text: string }[] = [];
  const quotes: WikiQuote[] = [];
  let pending: Pending | null = null;

  const flush = () => {
    if (!pending) return;
    const text = pending.parts
      .map((part) => cleanWikitext(part))
      .filter(Boolean)
      .join(" ")
      .replace(/^["“]|["”]$/g, "")
      .trim();
    if (pending.character && text.length >= minLength && text.length <= maxLength) {
      quotes.push({ character: pending.character, text, section: pending.section });
    }
    pending = null;
  };

  for (const rawLine of wikitext.split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = headingOf(line);
    if (heading) {
      flush();
      while (headings.length && headings[headings.length - 1]!.level >= heading.level) headings.pop();
      headings.push(heading);
      continue;
    }

    // A ":" line right after a bullet continues the same speech.
    if (pending && /^:(?!:)/.test(line)) {
      pending.parts.push(line.replace(/^:\s*/, ""));
      continue;
    }

    if (!/^\*(?!\*)/.test(line)) {
      // Sub-bullets (notes) and blank lines end nothing; anything else ends the quote.
      if (!/^\*\*/.test(line) && line !== "") flush();
      continue;
    }

    flush();
    if (headings.length === 0) continue;
    if (headings.some((h) => SKIPPED_SECTIONS.test(h.text))) continue;

    const body = line.replace(/^\*\s*/, "");
    const inline = inlineSpeaker(body);
    const specific = [...headings].reverse().find((h) => !GENERIC_SECTIONS.test(h.text));
    pending = {
      character: inline?.speaker ?? specific?.text ?? "",
      parts: [inline?.rest ?? body],
      section: headings[headings.length - 1]!.text,
    };
  }

  flush();
  return quotes;
}

/** "is a 2006 American sports drama film" -> 2006. Best effort. */
export function guessYear(wikitext: string): number | null {
  const match = /\bis an? (?:\[\[)?(\d{4})(?:\]\])?\b/.exec(cleanWikitext(wikitext.slice(0, 4000)));
  const year = Number(match?.[1]);
  return Number.isInteger(year) && year > 1880 && year < 2100 ? year : null;
}

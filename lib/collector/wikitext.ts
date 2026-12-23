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
/** Sections whose dialogue blocks are still worth reading (unlike taglines or cast lists). */
const NEVER_QUOTES =
  /^(taglines?|cast|voice cast|crew|credits|external links?|see also|about|quotes? about|references|notes|sources|trivia|misattributed|disputed|unsourced|production|reception|soundtrack)\b/i;

type Pending = { character: string; parts: string[]; section: string };
type BlockLine = { speaker: string; text: string };

/** ":'''Name''': words", ":'''Name:''' words" or ":Name: words" in dialogue. */
function dialogueSpeaker(content: string): { speaker: string; rest: string } | null {
  const bold = /^'''([^']{1,60}?):?'''\s*:?\s*(.+)$/.exec(content);
  if (bold?.[1] && bold[2]) return { speaker: cleanWikitext(bold[1]), rest: bold[2] };
  const plain = /^((?:\[\[[^\]]{1,60}\]\]|[A-Z][\w.'’-]*)(?:\s+(?:\[\[[^\]]{1,60}\]\]|[A-Z][\w.'’-]*)){0,3}):\s+(.+)$/.exec(content);
  if (plain?.[1] && plain[2]) return { speaker: cleanWikitext(plain[1]), rest: plain[2] };
  return null;
}

/** Stage directions in square brackets are not spoken, so they don't belong in the quote. */
function spokenText(parts: readonly string[]): string {
  return parts
    .map((part) => cleanWikitext(part).replace(/\[[^\]]*\]/g, " "))
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/^["“]|["”]$/g, "")
    .trim();
}

/**
 * Pulls single-speaker quotes from a Wikiquote page:
 * - top-level bullets under a character's heading (or with the speaker inline), and
 * - dialogue blocks (between "----" lines) in which only one character speaks.
 * Exchanges between several characters, taglines, cast lists and notes are skipped.
 */
export function parseWikiquotePage(wikitext: string, options: ParseOptions = {}): WikiQuote[] {
  const minLength = options.minLength ?? 12;
  // Long speeches are kept: the owner can trim them to the exact part they want in /dev/review.
  const maxLength = options.maxLength ?? 1200;
  const headings: { level: number; text: string }[] = [];
  const quotes: WikiQuote[] = [];
  let pending: Pending | null = null;
  let block: BlockLine[] = [];

  const sectionName = () => headings[headings.length - 1]?.text ?? "";
  const keep = (character: string, text: string, section: string) => {
    if (character && text.length >= minLength && text.length <= maxLength) quotes.push({ character, text, section });
  };

  const flushPending = () => {
    if (pending) keep(pending.character, spokenText(pending.parts), pending.section);
    pending = null;
  };

  const flushBlock = () => {
    const speakers = new Set(block.map((line) => line.speaker.toLowerCase()));
    if (block.length > 0 && speakers.size === 1 && !headings.some((h) => NEVER_QUOTES.test(h.text))) {
      keep(block[0]!.speaker, spokenText(block.map((line) => line.text)), sectionName());
    }
    block = [];
  };

  const flushAll = () => {
    flushPending();
    flushBlock();
  };

  for (const rawLine of wikitext.split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = headingOf(line);
    if (heading) {
      flushAll();
      while (headings.length && headings[headings.length - 1]!.level >= heading.level) headings.pop();
      headings.push(heading);
      continue;
    }

    if (line === "" || /^-{4,}$/.test(line)) {
      flushAll();
      continue;
    }

    if (/^:/.test(line)) {
      const content = line.replace(/^:+\s*/, "");
      const speech = dialogueSpeaker(content);
      if (speech) {
        // A reply after a bullet turns the bullet into the start of an exchange.
        if (pending) {
          block.push({ speaker: pending.character, text: pending.parts.join(" ") });
          pending = null;
        }
        block.push({ speaker: speech.speaker, text: speech.rest });
      } else if (pending) {
        // A plain ":" line right after a bullet continues the same speech.
        pending.parts.push(content);
      }
      // Otherwise it's a stage direction inside a dialogue block: ignore it.
      continue;
    }

    if (/^\*\*/.test(line)) continue; // Notes under a quote.

    if (!/^\*/.test(line)) {
      flushAll();
      continue;
    }

    flushAll();
    if (headings.length === 0) continue;

    const body = line.replace(/^\*\s*/, "");
    const inline = inlineSpeaker(body) ?? dialogueSpeaker(body);
    const skipped = headings.some((h) => SKIPPED_SECTIONS.test(h.text));

    if (inline) {
      // "* '''Name''': words" may start an exchange; the block decides once it ends.
      if (!headings.some((h) => NEVER_QUOTES.test(h.text))) block = [{ speaker: inline.speaker, text: inline.rest }];
      continue;
    }
    if (skipped) continue;

    const specific = [...headings].reverse().find((h) => !GENERIC_SECTIONS.test(h.text));
    pending = { character: specific?.text ?? "", parts: [body], section: sectionName() };
  }

  flushAll();
  return quotes;
}

/** "is a 2006 American sports drama film" -> 2006. Best effort. */
export function guessYear(wikitext: string): number | null {
  const match = /\bis an? (?:\[\[)?(\d{4})(?:\]\])?\b/.exec(cleanWikitext(wikitext.slice(0, 4000)));
  const year = Number(match?.[1]);
  return Number.isInteger(year) && year > 1880 && year < 2100 ? year : null;
}

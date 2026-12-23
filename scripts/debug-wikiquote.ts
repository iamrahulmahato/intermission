/**
 * Shows the structure of a Wikiquote page (headings and how many bullets each has)
 * without printing any quote text. Helps tune the collector's parser.
 *
 *   npx tsx scripts/debug-wikiquote.ts "Page or film title"
 */
import { findWikiquotePage, userAgent } from "../lib/collector/sources";

async function main() {
  const title = process.argv.slice(2).join(" ").trim();
  if (!title) throw new Error("Give a title.");
  const found = await findWikiquotePage(title);
  const page = found.ok ? found.data : null;
  console.log(`search result page: ${page ?? "none"}`);
  if (!page) return;

  const url = new URL("https://en.wikiquote.org/w/api.php");
  url.search = new URLSearchParams({ action: "parse", page, prop: "wikitext", redirects: "1", format: "json", formatversion: "2" }).toString();
  const data = (await (await fetch(url, { headers: { "user-agent": userAgent() } })).json()) as { parse?: { title: string; wikitext: string } };
  const wikitext = data.parse?.wikitext ?? "";
  console.log(`resolved title: ${data.parse?.title}, length: ${wikitext.length}`);

  let current = "(top)";
  const counts = new Map<string, { star: number; starStar: number; colon: number }>();
  for (const line of wikitext.split(/\r?\n/)) {
    const heading = /^(={2,5})\s*(.+?)\s*\1\s*$/.exec(line.trim());
    if (heading) {
      current = `${heading[1]!.length}:${heading[2]}`;
      continue;
    }
    const entry = counts.get(current) ?? { star: 0, starStar: 0, colon: 0 };
    if (/^\*\*/.test(line)) entry.starStar++;
    else if (/^\*/.test(line)) entry.star++;
    else if (/^:/.test(line)) entry.colon++;
    counts.set(current, entry);
  }
  for (const [heading, c] of counts) console.log(`${heading.padEnd(40)} *:${c.star} **:${c.starStar} ::${c.colon}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

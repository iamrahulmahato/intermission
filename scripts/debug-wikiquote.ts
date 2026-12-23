/**
 * Shows how a Wikiquote page is laid out, without printing any quote text:
 * the search results (page names), headings, and the shape of each kind of line.
 * Helps tune the collector's parser.
 *
 *   npx tsx scripts/debug-wikiquote.ts "Title" [--page "Exact Page"]
 */
import { userAgent } from "../lib/collector/sources";

const API = "https://en.wikiquote.org/w/api.php";

async function get(params: Record<string, string>) {
  const url = new URL(API);
  url.search = new URLSearchParams({ format: "json", formatversion: "2", ...params }).toString();
  return (await (await fetch(url, { headers: { "user-agent": userAgent() } })).json()) as Record<string, unknown>;
}

/** "* '''X''': ..." becomes "* B: ..." so the layout shows without any words. */
function shape(line: string): string {
  return line
    .slice(0, 40)
    .replace(/'''[^']*'''/g, "B")
    .replace(/''[^']*''/g, "I")
    .replace(/\[\[[^\]]*\]\]/g, "L")
    .replace(/[A-Za-z0-9]+/g, "w")
    .replace(/(w\s*)+/g, "w ")
    .trim();
}

async function main() {
  const args = process.argv.slice(2);
  const pageFlag = args.indexOf("--page");
  const explicit = pageFlag >= 0 ? args[pageFlag + 1] : undefined;
  const title = args.filter((_, i) => pageFlag < 0 || (i !== pageFlag && i !== pageFlag + 1)).join(" ").trim();

  let page = explicit;
  if (!page) {
    const search = await get({ action: "query", list: "search", srsearch: title, srlimit: "15" });
    const results = ((search.query as { search?: { title: string }[] } | undefined)?.search ?? []).map((r) => r.title);
    console.log(`search results for "${title}": ${results.join(" | ") || "(none)"}`);
    if ((search.error as { code?: string } | undefined)?.code) console.log(`error: ${(search.error as { code: string }).code}`);
    page = results[0];
  }
  if (!page) return;

  const data = await get({ action: "parse", page, prop: "wikitext", redirects: "1" });
  const wikitext = (data.parse as { wikitext?: string; title?: string } | undefined)?.wikitext ?? "";
  console.log(`page: ${(data.parse as { title?: string } | undefined)?.title ?? page}, ${wikitext.length} chars`);

  const shapes = new Map<string, number>();
  const headings: string[] = [];
  for (const line of wikitext.split(/\r?\n/)) {
    const heading = /^(={2,5})\s*(.+?)\s*\1\s*$/.exec(line.trim());
    if (heading) {
      if (headings.length < 25) headings.push(`${heading[1]!.length}:${heading[2]}`);
      continue;
    }
    if (!/^[*:#]/.test(line)) continue;
    const key = shape(line);
    shapes.set(key, (shapes.get(key) ?? 0) + 1);
  }
  console.log(`first headings: ${headings.join(" / ")}`);
  console.log("line shapes (most common first):");
  [...shapes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([key, count]) => console.log(`  ${String(count).padStart(4)}  ${key}`));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

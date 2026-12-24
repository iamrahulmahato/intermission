/**
 * Re-sorts the moods of quotes that were approved with the automatic mood
 * suggestion, after the suggestion rules change. Quotes whose moods were picked
 * by hand are never touched. Prints counts only, never quote text.
 *
 * Two steps, so "automatic" is judged by the OLD rules:
 *   1. Before changing lib/collector/suggest.ts:
 *        npx tsx scripts/migrations/retag-auto-moods.ts --capture ids.json
 *      (saves the ids of quotes whose moods equal the current suggestion)
 *   2. After changing it:
 *        npx tsx scripts/migrations/retag-auto-moods.ts --apply ids.json
 *      (backs up data/quotes.json, then re-suggests moods for those ids)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { suggestMoods } from "../../lib/collector/suggest";
import { DATA_FILES } from "../../lib/data-files";
import { readJsonArray, withFileLock, writeJsonFile } from "../../lib/dev/json-files";
import { MOODS } from "../../lib/moods";
import { findQuoteProblems } from "../../lib/quotes/parse";

type Entry = { id: string; text: string; moods: string[] } & Record<string, unknown>;

function sameMoods(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((mood, i) => b[i] === mood);
}

function moodCounts(quotes: readonly Entry[]): string {
  return MOODS.map((mood) => `${mood.slug} ${quotes.filter((q) => q.moods.includes(mood.slug)).length}`).join(", ");
}

async function capture(path: string) {
  const quotes = (await readJsonArray(DATA_FILES.quotes, "data/quotes.json")) as Entry[];
  const ids = quotes.filter((q) => sameMoods(q.moods, suggestMoods(q.text))).map((q) => q.id);
  await writeFile(path, JSON.stringify(ids), "utf8");
  console.log(`Saved ${ids.length} ids of automatically tagged quotes (of ${quotes.length}).`);
}

async function apply(path: string) {
  const ids = new Set(JSON.parse(await readFile(path, "utf8")) as string[]);
  await withFileLock(async () => {
    const quotes = (await readJsonArray(DATA_FILES.quotes, "data/quotes.json")) as Entry[];

    const backupDir = join(DATA_FILES.dir, "backups");
    await mkdir(backupDir, { recursive: true });
    const backup = join(backupDir, `quotes-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    await writeFile(backup, `${JSON.stringify(quotes, null, 2)}\n`, "utf8");

    let changed = 0;
    let kept = 0;
    const next = quotes.map((quote) => {
      if (!ids.has(quote.id)) return quote;
      const moods = suggestMoods(quote.text);
      if (moods.length === 0) {
        kept++;
        return quote;
      }
      if (!sameMoods(moods, quote.moods)) changed++;
      return { ...quote, moods };
    });

    const { problems } = findQuoteProblems(next);
    if (problems.length > 0) throw new Error(`Not saved: the result would have ${problems.length} schema problems.`);
    await writeJsonFile(DATA_FILES.quotes, next);

    console.log(`Backup: ${backup}`);
    console.log(`Re-sorted ${changed} quotes; ${kept} kept their moods (no clear match); ${quotes.length - ids.size} hand-tagged quotes untouched.`);
    console.log(`Before: ${moodCounts(quotes)}`);
    console.log(`After:  ${moodCounts(next)}`);
  });
}

async function main() {
  const [mode, path] = process.argv.slice(2);
  if (!path || (mode !== "--capture" && mode !== "--apply")) {
    throw new Error("Usage: retag-auto-moods.ts --capture <ids.json> | --apply <ids.json>");
  }
  if (mode === "--capture") await capture(path);
  else await apply(path);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

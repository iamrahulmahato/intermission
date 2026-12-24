/**
 * Removes the two starter entries (ids starting with "placeholder-") from
 * data/quotes.json once real quotes are in. Prints counts only.
 * Holds the shared write lock, so it can run while the dev server or the
 * collector is running.
 *
 *   npx tsx scripts/remove-placeholders.ts
 */
import { DATA_FILES } from "../lib/data-files";
import { readJsonArray, withFileLock, writeJsonFile } from "../lib/dev/json-files";

async function main() {
  await withFileLock(async () => {
    const quotes = await readJsonArray(DATA_FILES.quotes, "data/quotes.json");
    const kept = quotes.filter((entry) => !String((entry as { id?: unknown }).id ?? "").startsWith("placeholder-"));
    const removed = quotes.length - kept.length;
    if (removed === 0) {
      console.log("No placeholder quotes found. Nothing changed.");
      return;
    }
    if (kept.length === 0) {
      console.log("Only placeholder quotes are in the file. Add a real quote first, so the pages have something to show.");
      return;
    }
    await writeJsonFile(DATA_FILES.quotes, kept);
    console.log(`Removed ${removed} placeholder quote${removed === 1 ? "" : "s"}. ${kept.length} quotes left.`);
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

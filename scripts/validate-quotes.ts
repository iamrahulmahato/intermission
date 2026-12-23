/**
 * Validates data/quotes.json with the Zod schema. Runs before every build.
 * On failure it names each entry and problem, but never prints quote text.
 *
 *   npm run validate
 */
import { readFile } from "node:fs/promises";
import { DATA_FILES } from "../lib/data-files";
import { QuotesFileError, parseQuotesFile } from "../lib/quotes/parse";
import { parseJsonSafely } from "../lib/quotes/read-json";

async function main() {
  const source = await readFile(DATA_FILES.quotes, "utf8");
  const quotes = parseQuotesFile(parseJsonSafely(source, "data/quotes.json"));

  const unverified = quotes.filter((quote) => !quote.verified).length;
  const titles = new Set(quotes.map((quote) => `${quote.title}|${quote.year}`)).size;
  console.log(
    `data/quotes.json is valid: ${quotes.length} quotes from ${titles} titles` +
      (unverified ? ` (${unverified} not verified yet)` : ""),
  );
}

main().catch((error: unknown) => {
  if (error instanceof QuotesFileError || (error instanceof Error && error.name === "JsonSyntaxError")) {
    console.error(`\n${error.message}\n`);
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exit(1);
});

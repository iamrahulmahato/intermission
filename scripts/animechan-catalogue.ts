/**
 * Downloads Animechan's list of anime (names and quote counts, no quotes) to
 * data/animechan-catalogue.json, so the collector asks for exact names and
 * never spends its hourly budget on anime Animechan doesn't have.
 * Uses one request per page (about 5) from the shared hourly budget.
 *
 *   npx tsx scripts/animechan-catalogue.ts
 */
import { existsSync } from "node:fs";
import { downloadCatalogue } from "../lib/collector/animechan-catalogue";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  const result = await downloadCatalogue();
  if (result.status === "blocked") {
    console.log(`Animechan's hourly limit is used up. Run this again after ${result.until.toLocaleTimeString()}.`);
  } else if (result.status === "failed") {
    console.log(`Animechan didn't answer (${result.reason}).`);
  } else {
    const withQuotes = result.entries.filter((e) => e.quoteCount > 0);
    console.log(
      `Saved ${result.entries.length} anime (${withQuotes.length} with quotes, ${withQuotes.reduce((s, e) => s + e.quoteCount, 0)} quotes in total).`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Quote collector. Fetches candidate quotes into data/candidates.json for
 * review at /dev/review. It prints counts only, never quote text.
 *
 *   npm run collect -- "<title>" [--anime | --movie | --series] [--year 2006]
 *                      [--page "Wikiquote Page Name"] [--query "Animechan name"] [--pages 2] [--force]
 *   npm run collect -- --list            # every title in data/collect-list.json
 *
 * Anime comes from Animechan (free tier: 10 requests per hour), movies and
 * series from Wikiquote (CC BY-SA 4.0, credited per quote).
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { collectTitle, type CollectOptions, type CollectOutcome } from "../lib/collector/run";
import { QUOTE_TYPES } from "../lib/quotes/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const USAGE =
  'Usage: npm run collect -- "<title>" [--anime | --movie | --series] [--wikiquote | --animechan] [--year 2006] [--page "Wikiquote Page"] [--query "Animechan name"] [--pages 2] [--force]\n' +
  "       npm run collect -- --list [--retry-empty] [--force]";

function fail(message: string): never {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(1);
}

type Parsed = { list: boolean; retryEmpty: boolean; options: CollectOptions };

function parseArgs(argv: string[]): Parsed {
  const options: CollectOptions = { title: "", type: null, year: null, page: null, query: null, source: null, pages: 2, force: false };
  let list = false;
  let retryEmpty = false;
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--list") list = true;
    else if (arg === "--retry-empty") retryEmpty = true;
    else if (arg === "--anime") options.type = "anime";
    else if (arg === "--movie") options.type = "movie";
    else if (arg === "--series") options.type = "series";
    else if (arg === "--force") options.force = true;
    else if (arg === "--wikiquote") options.source = "wikiquote";
    else if (arg === "--animechan") options.source = "animechan";
    else if (arg === "--year") options.year = Number(argv[++i]);
    else if (arg === "--page") options.page = argv[++i] ?? null;
    else if (arg === "--query") options.query = argv[++i] ?? null;
    else if (arg === "--pages") options.pages = Number(argv[++i]);
    else if (arg.startsWith("--")) fail(`Unknown option ${arg}`);
    else rest.push(arg);
  }
  options.title = rest.join(" ").trim();
  if (!list && !options.title) fail("Please give a title, or use --list.");
  if (options.year !== null && !(Number.isInteger(options.year) && options.year > 1880 && options.year < 2100)) {
    fail("--year must be a year like 2006.");
  }
  if (!Number.isInteger(options.pages) || options.pages < 1 || options.pages > 10) fail("--pages must be between 1 and 10.");
  options.retryEmpty = retryEmpty;
  return { list, retryEmpty, options };
}

const SOURCES = ["animechan", "wikiquote"] as const;

const ListSchema = z.array(
  z.strictObject({
    title: z.string().trim().min(1),
    type: z.enum(QUOTE_TYPES).optional(),
    year: z.int().min(1888).max(2100).optional(),
    page: z.string().trim().min(1).optional(),
    query: z.string().trim().min(1).optional(),
    pages: z.int().min(1).max(10).optional(),
    /** Anime defaults to both sources; movies and series to Wikiquote. */
    sources: z.array(z.enum(SOURCES)).min(1).optional(),
    /** false: only accept "(film)" / "(TV series)" style pages, never the bare title. */
    exact: z.boolean().optional(),
  }),
);

function describe(outcome: CollectOutcome): string {
  if (outcome.status !== "saved") return `${outcome.status}: ${outcome.message}`;
  const extra = outcome.duplicates ? `, ${outcome.duplicates} already known` : "";
  return `saved ${outcome.saved} ${outcome.message}${extra}`;
}

async function runList(force: boolean, retryEmpty: boolean) {
  const path = join(process.cwd(), "data/collect-list.json");
  const parsed = ListSchema.safeParse(JSON.parse(await readFile(path, "utf8")));
  if (!parsed.success) fail("data/collect-list.json should be a list of { title, type?, year?, page?, query?, pages? }.");

  let saved = 0;
  let waiting = 0;
  for (const entry of parsed.data) {
    const sources = entry.sources ?? (entry.type === "anime" ? ["animechan", "wikiquote"] : ["wikiquote"]);
    for (const source of sources) {
      const outcome = await collectTitle({
        title: entry.title,
        type: entry.type ?? null,
        year: entry.year ?? null,
        page: entry.page ?? null,
        query: entry.query ?? null,
        source,
        ...(entry.exact === undefined ? {} : { allowExactPage: entry.exact }),
        pages: entry.pages ?? 1,
        force,
        retryEmpty,
      });
      saved += outcome.saved;
      if (outcome.status === "rate-limited") waiting++;
      console.log(`${entry.title.slice(0, 44).padEnd(45)} ${source.padEnd(10)} ${describe(outcome)}`);
    }
  }
  console.log(`\nSaved ${saved} new candidates in total. Review them at http://localhost:3000/dev/review`);
  if (waiting > 0) console.log(`${waiting} anime title(s) hit Animechan's hourly limit. Run the same command again in an hour to fetch them.`);
}

async function main() {
  const { list, retryEmpty, options } = parseArgs(process.argv.slice(2));
  if (list) return runList(options.force, retryEmpty);
  const outcome = await collectTitle(options);
  console.log(`"${options.title}": ${describe(outcome)}. Review at http://localhost:3000/dev/review`);
}

main().catch((error: unknown) => {
  console.error(`The collector stopped: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

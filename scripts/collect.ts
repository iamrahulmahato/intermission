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
import { downloadCatalogue, readCatalogue } from "../lib/collector/animechan-catalogue";
import { collectShowSource, collectTitle, type CollectOptions, type CollectOutcome } from "../lib/collector/run";
import { SHOW_SOURCES } from "../lib/collector/show-sources";
import { animechanHourlyLimit } from "../lib/collector/sources";
import { rateWindow, readState } from "../lib/collector/state";
import { QUOTE_TYPES } from "../lib/quotes/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const USAGE =
  'Usage: npm run collect -- "<title>" [--anime | --movie | --series] [--wikiquote | --animechan] [--year 2006] [--page "Wikiquote Page"] [--query "Animechan name"] [--pages 2] [--force]\n' +
  "       npm run collect -- --list [--wait] [--retry-empty] [--force]";

function fail(message: string): never {
  console.error(`${message}\n\n${USAGE}`);
  process.exit(1);
}

type Parsed = { list: boolean; retryEmpty: boolean; wait: boolean; options: CollectOptions };

function parseArgs(argv: string[]): Parsed {
  const options: CollectOptions = { title: "", type: null, year: null, page: null, query: null, source: null, pages: 2, force: false };
  let list = false;
  let retryEmpty = false;
  let wait = false;
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--list") list = true;
    else if (arg === "--retry-empty") retryEmpty = true;
    else if (arg === "--wait") wait = true;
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
  return { list, retryEmpty, wait, options };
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

type ListEntry = z.infer<typeof ListSchema>[number];
type Job = { entry: ListEntry; source: "animechan" | "wikiquote" };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function line(title: string, source: string, outcome: CollectOutcome) {
  console.log(`${title.slice(0, 44).padEnd(45)} ${source.padEnd(10)} ${describe(outcome)}`);
}

async function runJob(job: Job, force: boolean, retryEmpty: boolean): Promise<CollectOutcome> {
  const { entry, source } = job;
  return collectTitle({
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
}

/** When the next Animechan request is allowed, from the shared state. */
async function nextAnimechanSlot(): Promise<Date> {
  const state = await readState();
  return rateWindow(state.animechanRequests, animechanHourlyLimit(), new Date()).nextFreeAt;
}

async function runList(force: boolean, retryEmpty: boolean, wait: boolean) {
  const path = join(process.cwd(), "data/collect-list.json");
  const parsed = ListSchema.safeParse(JSON.parse(await readFile(path, "utf8")));
  if (!parsed.success) fail("data/collect-list.json should be a list of { title, type?, year?, page?, query?, pages?, sources?, exact? }.");

  let saved = 0;

  // Whole-show sources first: one request each, remembered afterwards.
  for (const show of SHOW_SOURCES) {
    for (const outcome of await collectShowSource(show, force)) {
      saved += outcome.saved;
      line(outcome.title, "show", outcome);
    }
  }

  let queue: Job[] = parsed.data.flatMap((entry) =>
    (entry.sources ?? (entry.type === "anime" ? ["animechan", "wikiquote"] : ["wikiquote"])).map((source) => ({ entry, source })),
  );

  for (let round = 1; queue.length > 0; round++) {
    // Animechan's catalogue (names only) lets every request ask for an anime it really has.
    if (queue.some((job) => job.source === "animechan") && !(await readCatalogue())) {
      const download = await downloadCatalogue();
      if (download.status === "saved") console.log(`Downloaded Animechan's catalogue: ${download.entries.length} anime.`);
      else if (download.status === "blocked") console.log("Animechan's catalogue will be downloaded once the hourly limit resets.");
    }
    const retry: Job[] = [];
    for (const job of queue) {
      const outcome = await runJob(job, force, retryEmpty);
      saved += outcome.saved;
      line(job.entry.title, job.source, outcome);
      const transient = outcome.status === "failed" && /rate-limited|timeout|network|http/.test(outcome.message);
      if (outcome.status === "rate-limited" || (transient && round < 3)) retry.push(job);
    }
    queue = retry;
    if (queue.length === 0) break;
    if (!wait) {
      console.log(`\n${queue.length} title(s) are waiting on a rate limit. Run again later, or add --wait to keep going.`);
      break;
    }
    const animechanLeft = queue.filter((job) => job.source === "animechan").length;
    const next = animechanLeft > 0 ? await nextAnimechanSlot() : new Date(Date.now() + 60_000);
    const ms = Math.max(30_000, next.getTime() - Date.now() + 5_000);
    console.log(`\nWaiting until ${new Date(Date.now() + ms).toLocaleTimeString()} for the next slot (${queue.length} left, ${animechanLeft} on Animechan)…`);
    await sleep(ms);
    // Retries shouldn't be blocked by the "already fetched" marker of a failed attempt.
    retryEmpty = true;
  }

  console.log(`\nSaved ${saved} new candidates in total. Review them at http://localhost:3000/dev/review`);
}

async function main() {
  const { list, retryEmpty, wait, options } = parseArgs(process.argv.slice(2));
  if (list) return runList(options.force, retryEmpty, wait);
  const outcome = await collectTitle(options);
  console.log(`"${options.title}": ${describe(outcome)}. Review at http://localhost:3000/dev/review`);
}

main().catch((error: unknown) => {
  console.error(`The collector stopped: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

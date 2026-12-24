/**
 * Reads the text in your quote screenshots with OCR (Tesseract, runs locally)
 * and saves it as candidates in data/candidates.json, linked to the screenshot
 * it came from. Nothing is uploaded. It prints titles and counts only.
 *
 *   npm run ocr                 # every screenshot not read yet
 *   npm run ocr -- --force      # read everything again
 *   npm run ocr -- --limit 20   # try it on a few first
 *
 * Review at /dev/review: each candidate shows its screenshot next to the text,
 * so you can fix what OCR misread and add the character.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { createScheduler, createWorker, OEM } from "tesseract.js";
import type { RawFind } from "../lib/collector/build";
import { pickQuoteText, titleFromScreenshotName, type OcrLine, type OcrPick } from "../lib/collector/ocr-text";
import { saveFinds } from "../lib/collector/run";
import { readState, updateState } from "../lib/collector/state";
import { getScreenshotsDir } from "../lib/data-files";
import { listScreenshotFiles } from "../lib/dev/screenshots";
import { pickAniListMatch, searchAniList } from "../lib/media/anilist";
import { searchTmdb } from "../lib/media/tmdb";
import { normalizeForCompare } from "../lib/quotes/ids";
import type { QuoteType } from "../lib/quotes/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const WORKERS = 3;
const MIN_CONFIDENCE = 75;

type Variant = "white" | "plain";

/**
 * Two ways to prepare a frame. "white" keeps only bright pixels, which isolates
 * white or yellow subtitles from the picture behind them; "plain" is a cleaned-up
 * greyscale copy for screenshots of dark text on a light background.
 */
async function prepare(path: string, variant: Variant) {
  const meta = await sharp(path).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const scale = width > 0 && width < 1600 ? 2 : 1;
  let pipeline = sharp(path).greyscale().resize({ width: width * scale });
  pipeline = variant === "white" ? pipeline.threshold(200).negate() : pipeline.normalize();
  return { buffer: await pipeline.png().toBuffer(), height: height * scale };
}

type Scheduler = ReturnType<typeof createScheduler>;

async function read(scheduler: Scheduler, path: string, variant: Variant): Promise<OcrPick | null> {
  const { buffer, height } = await prepare(path, variant);
  const { data } = await scheduler.addJob("recognize", buffer, {}, { blocks: true });
  const lines: OcrLine[] = (data.blocks ?? []).flatMap((block) =>
    block.paragraphs.flatMap((paragraph) =>
      paragraph.lines.map((line) => ({ text: line.text, confidence: line.confidence, bbox: line.bbox })),
    ),
  );
  return pickQuoteText(lines, height);
}

const score = (pick: OcrPick | null) => (pick ? pick.confidence * Math.min(pick.text.length, 200) : 0);

async function readScreenshot(scheduler: Scheduler, path: string): Promise<OcrPick | null> {
  const white = await read(scheduler, path, "white");
  if (white && white.confidence >= 88) return white;
  const plain = await read(scheduler, path, "plain");
  const best = score(plain) > score(white) ? plain : white;
  return best && best.confidence >= MIN_CONFIDENCE ? best : null;
}

type TitleInfo = {
  title: string;
  year: number | null;
  type: QuoteType | null;
  anilistId: number | null;
  translation: "sub" | null;
};

/** Looks the title up on TMDB (and AniList for anime) once per group of screenshots. */
async function resolveTitle(guess: string): Promise<TitleInfo> {
  const fallback: TitleInfo = { title: guess, year: null, type: null, anilistId: null, translation: null };
  const token = process.env.TMDB_READ_TOKEN?.trim() || undefined;
  const search = await searchTmdb(guess, { mediaType: "multi" }, token);
  if (!search.ok || search.data.length === 0) return fallback;

  const wanted = normalizeForCompare(guess);
  const match =
    search.data.find((r) => normalizeForCompare(r.title) === wanted || normalizeForCompare(r.originalTitle) === wanted) ??
    search.data.find((r) => normalizeForCompare(r.title).startsWith(wanted));
  if (!match) return fallback;

  const type: QuoteType = match.looksLikeAnime ? "anime" : match.mediaType === "tv" ? "series" : "movie";
  let anilistId: number | null = null;
  if (type === "anime") {
    const anilist = await searchAniList(match.title);
    if (anilist.ok) anilistId = pickAniListMatch(anilist.data, match.title, match.year)?.id ?? null;
  }
  const foreign = match.originalLanguage !== null && match.originalLanguage !== "en";
  return {
    title: match.title,
    year: match.year,
    type,
    anilistId,
    // The screenshot shows English text over a non-English title: that's a subtitle.
    translation: type === "anime" || foreign ? "sub" : null,
  };
}

function parseArgs(argv: string[]) {
  const force = argv.includes("--force");
  const limitIndex = argv.indexOf("--limit");
  const limit = limitIndex >= 0 ? Number(argv[limitIndex + 1]) : Infinity;
  if (!(limit > 0)) throw new Error("--limit must be a positive number.");
  return { force, limit };
}

async function main() {
  const { force, limit } = parseArgs(process.argv.slice(2));
  const files = await listScreenshotFiles();
  if (files.length === 0) {
    console.log(`No screenshots found in ${getScreenshotsDir()}. Set SCREENSHOTS_DIR in .env.local if they live elsewhere.`);
    return;
  }

  const state = await readState();
  const todo = files.filter((file) => force || !state.fetched[`screenshot:${file}`]).slice(0, limit);
  console.log(`${files.length} screenshots, ${todo.length} to read.`);
  if (todo.length === 0) return;

  const groups = new Map<string, string[]>();
  for (const file of todo) {
    const guess = titleFromScreenshotName(file) || "Untitled";
    groups.set(guess, [...(groups.get(guess) ?? []), file]);
  }

  const scheduler = createScheduler();
  const cachePath = join(process.cwd(), "node_modules/.cache/tesseract");
  for (let i = 0; i < WORKERS; i++) {
    scheduler.addWorker(await createWorker("eng", OEM.LSTM_ONLY, { cachePath, logger: () => {}, errorHandler: () => {} }));
  }

  let read = 0;
  let withText = 0;
  let saved = 0;
  try {
    for (const [guess, groupFiles] of groups) {
      const info = await resolveTitle(guess);
      const picks = await Promise.all(
        groupFiles.map(async (file) => ({ file, pick: await readScreenshot(scheduler, join(getScreenshotsDir(), file)).catch(() => null) })),
      );
      read += groupFiles.length;

      const finds: RawFind[] = picks.flatMap(({ file, pick }) => (pick ? [{ text: pick.text, character: "", screenshot: file }] : []));
      withText += finds.length;

      let savedHere = 0;
      let duplicates = 0;
      if (finds.length > 0) {
        const result = await saveFinds({
          key: `screenshots:${info.title}`,
          title: info.title,
          year: info.year,
          type: info.type,
          anilistId: info.anilistId,
          source: { name: "My screenshots", url: null, license: null },
          finds,
        });
        if (!result.ok) throw new Error(result.error);
        savedHere = result.saved;
        duplicates = result.duplicates;
        saved += savedHere;
      }

      await updateState((next) => {
        const at = new Date().toISOString();
        for (const file of groupFiles) next.fetched[`screenshot:${file}`] = { title: info.title, source: "OCR", at, saved: 0 };
      });

      const found = info.year ? `${info.title} (${info.year}, ${info.type})` : `${guess} (not found on TMDB)`;
      console.log(
        `${found.slice(0, 54).padEnd(55)} ${String(groupFiles.length).padStart(3)} read, ${String(finds.length).padStart(3)} with text, ${String(savedHere).padStart(3)} saved` +
          (duplicates ? `, ${duplicates} already known` : ""),
      );
    }
  } finally {
    await scheduler.terminate();
  }

  console.log(`\nRead ${read} screenshots: ${withText} had readable text, ${saved} new candidates saved.`);
  console.log("Review them at http://localhost:3000/dev/review (each one shows its screenshot).");
}

main().catch((error: unknown) => {
  console.error(`OCR stopped: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

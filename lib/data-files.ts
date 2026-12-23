import { isAbsolute, join } from "node:path";

const dir = join(process.cwd(), "data");

/** Files the owner's tools read and write. Only scripts and dev tools use these. */
export const DATA_FILES = {
  dir,
  quotes: join(dir, "quotes.json"),
  candidates: join(dir, "candidates.json"),
  collectorState: join(dir, "collector-state.json"),
} as const;

export function getScreenshotsDir(): string {
  const configured =
    process.env.SCREENSHOTS_DIR?.trim() || "some-personal-quote-collection/QUOTES";
  // Dev-only folder: keep it out of production file tracing, or every screenshot would ship.
  return isAbsolute(configured) ? configured : join(/*turbopackIgnore: true*/ process.cwd(), configured);
}

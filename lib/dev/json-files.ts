import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { parseJsonSafely } from "@/lib/quotes/read-json";

let queue: Promise<unknown> = Promise.resolve();

/** Runs file updates one at a time, so two saves can't overwrite each other. */
export function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function readJsonFile(path: string, label: string, fallback: unknown): Promise<unknown> {
  let source: string;
  try {
    source = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
  if (!source.trim()) return fallback;
  return parseJsonSafely(source, label);
}

export async function readJsonArray(path: string, label: string): Promise<unknown[]> {
  const value = await readJsonFile(path, label, []);
  if (!Array.isArray(value)) throw new Error(`${label} must contain a JSON array.`);
  return value;
}

const RETRYABLE = new Set(["EPERM", "EACCES", "EBUSY"]);

/**
 * Writes to a temp file first, then renames it over the original. On Windows
 * the rename can fail for a moment while an editor, indexer or antivirus has
 * the file open, so it retries, and as a last resort writes in place.
 */
export async function writeJsonFile(path: string, value: unknown): Promise<void> {
  const body = `${JSON.stringify(value, null, 2)}\n`;
  const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, body, "utf8");
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      await rename(temp, path);
      return;
    } catch (error) {
      if (!RETRYABLE.has((error as NodeJS.ErrnoException).code ?? "")) {
        await unlink(temp).catch(() => undefined);
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 60 * (attempt + 1)));
    }
  }
  await writeFile(path, body, "utf8");
  await unlink(temp).catch(() => undefined);
}

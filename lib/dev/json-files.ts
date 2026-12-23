import { open, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DATA_FILES } from "@/lib/data-files";
import { parseJsonSafely } from "@/lib/quotes/read-json";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const lockPath = () => join(DATA_FILES.dir, ".write.lock");
const STALE_MS = 60_000;

/**
 * A lock file shared by every process that writes the data files: the dev
 * server (/dev/add, /dev/review) and the collector. Without it, approving in
 * the browser while the collector runs could lose one side's changes.
 */
async function acquireLock(timeoutMs = 45_000): Promise<() => Promise<void>> {
  const path = lockPath();
  const started = Date.now();
  for (;;) {
    try {
      const handle = await open(path, "wx");
      await handle.writeFile(String(process.pid));
      await handle.close();
      return () => unlink(path).catch(() => undefined);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const info = await stat(path).catch(() => null);
      if (info && Date.now() - info.mtimeMs > STALE_MS) {
        await unlink(path).catch(() => undefined);
        continue;
      }
      if (Date.now() - started > timeoutMs) {
        throw new Error("Another process is still writing the data files. Try again in a moment.");
      }
      await sleep(120);
    }
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs a read-modify-write of the data files while holding the shared lock. */
export function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue
    .catch(() => undefined)
    .then(async () => {
      const release = await acquireLock();
      try {
        return await task();
      } finally {
        await release();
      }
    });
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
      await sleep(60 * (attempt + 1));
    }
  }
  await writeFile(path, body, "utf8");
  await unlink(temp).catch(() => undefined);
}

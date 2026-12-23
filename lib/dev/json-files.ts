import { readFile, rename, writeFile } from "node:fs/promises";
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

/** Writes to a temp file first, then renames it over the original. */
export async function writeJsonFile(path: string, value: unknown): Promise<void> {
  const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temp, path);
}

// Used by the dev-only route and by scripts, so no "server-only" here (it throws outside Next).
import { readdir } from "node:fs/promises";
import { extname } from "node:path";
import { getScreenshotsDir } from "@/lib/data-files";

const IMAGE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export type ScreenshotGroup = { title: string; files: string[] };

export function contentTypeFor(name: string): string | null {
  return IMAGE_TYPES[extname(name).toLowerCase()] ?? null;
}

/** Image file names in the screenshot folder, or an empty list if it doesn't exist. */
export async function listScreenshotFiles(): Promise<string[]> {
  try {
    const entries = await readdir(getScreenshotsDir(), { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && contentTypeFor(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  } catch {
    return [];
  }
}

/** "Before_Sunrise (12).png" and "(3)The.Big.Door.Prize.png" become readable title guesses. */
export function titleFromFileName(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/\(\d+\)/g, "")
    .replace(/\((?:s|season\s*)\d+\)/gi, "")
    .replace(/[._]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function groupScreenshots(files: readonly string[]): ScreenshotGroup[] {
  const groups = new Map<string, string[]>();
  for (const file of files) {
    const title = titleFromFileName(file) || "Untitled";
    const key = title.toLowerCase();
    const group = groups.get(key);
    if (group) group.push(file);
    else groups.set(key, [file]);
  }
  return [...groups.entries()]
    .map(([, list]) => ({ title: titleFromFileName(list[0]!) || "Untitled", files: list }))
    .sort((a, b) => a.title.localeCompare(b.title, "en"));
}

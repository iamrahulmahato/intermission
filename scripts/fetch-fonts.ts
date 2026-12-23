/**
 * Downloads the web fonts once, so builds never depend on Google Fonts.
 *
 * - Latin subsets (woff2) of Dela Gothic One, Zen Kaku Gothic New and DotGothic16.
 * - A tiny Japanese subset with only the characters this site's UI uses,
 *   found by scanning app/, components/ and lib/. Re-run after adding Japanese text:
 *
 *   npx tsx scripts/fetch-fonts.ts
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";

const OUT = join(process.cwd(), "assets/fonts/web");
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

const LATIN = [
  ["dela-gothic-one", "dela-gothic-one-latin-400-normal.woff2"],
  ["zen-kaku-gothic-new", "zen-kaku-gothic-new-latin-400-normal.woff2"],
  ["zen-kaku-gothic-new", "zen-kaku-gothic-new-latin-500-normal.woff2"],
  ["zen-kaku-gothic-new", "zen-kaku-gothic-new-latin-700-normal.woff2"],
  ["dotgothic16", "dotgothic16-latin-400-normal.woff2"],
] as const;

const JAPANESE = [
  { family: "Dela Gothic One", file: "dela-gothic-one-ja-subset.woff2" },
  { family: "DotGothic16", file: "dotgothic16-ja-subset.woff2" },
] as const;

async function download(url: string, headers: Record<string, string> = {}): Promise<Uint8Array> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 3) throw new Error(`Couldn't download ${url}: ${(error as Error).message}`);
    }
  }
  throw new Error("unreachable");
}

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(path);
      return [".ts", ".tsx", ".css"].includes(extname(entry.name)) ? [path] : [];
    }),
  );
  return nested.flat();
}

/** Every Japanese character (kana, kanji, Japanese punctuation) used in the UI source. */
async function japaneseCharacters(): Promise<string> {
  const files = (await Promise.all(["app", "components", "lib"].map((dir) => sourceFiles(join(process.cwd(), dir))))).flat();
  const chars = new Set<string>();
  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const char of source.match(/[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/gu) ?? []) chars.add(char);
  }
  return [...chars].sort().join("");
}

async function main() {
  await mkdir(OUT, { recursive: true });

  for (const [pkg, file] of LATIN) {
    const bytes = await download(`https://cdn.jsdelivr.net/npm/@fontsource/${pkg}@5/files/${file}`);
    await writeFile(join(OUT, file), bytes);
    console.log(`latin     ${file} (${bytes.byteLength} bytes)`);
  }

  const text = await japaneseCharacters();
  console.log(`japanese  ${text.length} characters found in the UI`);
  for (const { family, file } of JAPANESE) {
    const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}&text=${encodeURIComponent(text)}&display=swap`;
    const css = new TextDecoder().decode(await download(cssUrl, { "user-agent": BROWSER_UA }));
    const fontUrl = /url\((https:[^)]+)\)/.exec(css)?.[1];
    if (!fontUrl) throw new Error(`No font URL in the Google Fonts response for ${family}`);
    const bytes = await download(fontUrl);
    await writeFile(join(OUT, file), bytes);
    console.log(`japanese  ${file} (${bytes.byteLength} bytes)`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

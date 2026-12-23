/**
 * Creates the data files with placeholder content when they don't exist yet.
 * It never overwrites an existing file.
 *
 *   npx tsx scripts/init-data.ts
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { DATA_FILES } from "../lib/data-files";
import { MOOD_SLUGS } from "../lib/moods";

const placeholders = [
  {
    id: "placeholder-quote-1",
    text: "Placeholder quote 1",
    character: "Example Character",
    title: "Example Movie",
    year: 2000,
    type: "movie",
    tmdb: null,
    anilistId: null,
    moods: [...MOOD_SLUGS],
    context: "A placeholder so the pages have something to show.",
    spoiler: false,
    translation: null,
    backdropPath: null,
    verified: false,
  },
  {
    id: "placeholder-quote-2",
    text: "Placeholder quote 2",
    character: "Example Hero",
    title: "Example Anime",
    year: 2001,
    type: "anime",
    tmdb: null,
    anilistId: null,
    moods: [...MOOD_SLUGS],
    context: "Another placeholder. Add real quotes through /dev/add.",
    spoiler: false,
    translation: "sub",
    backdropPath: null,
    verified: false,
  },
];

async function createIfMissing(path: string, value: unknown) {
  if (existsSync(path)) {
    console.log(`kept      ${path} (already exists)`);
    return;
  }
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  console.log(`created   ${path}`);
}

async function main() {
  await mkdir(DATA_FILES.dir, { recursive: true });
  await createIfMissing(DATA_FILES.quotes, placeholders);
  await createIfMissing(DATA_FILES.candidates, []);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

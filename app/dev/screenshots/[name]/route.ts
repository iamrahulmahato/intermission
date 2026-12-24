import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getScreenshotsDir } from "@/lib/data-files";
import { isDevToolsEnabled } from "@/lib/dev/guard";
import { contentTypeFor, listScreenshotFiles } from "@/lib/dev/screenshots";

// Only names from the folder listing are served, so "../" paths can't be read.
export async function GET(_request: Request, context: RouteContext<"/dev/screenshots/[name]">) {
  if (!isDevToolsEnabled()) return new Response("Not found", { status: 404 });

  const { name } = await context.params;
  const decoded = decodeURIComponent(name);
  const files = await listScreenshotFiles();
  const type = contentTypeFor(decoded);
  if (!type || !files.includes(decoded)) return new Response("Not found", { status: 404 });

  const bytes = await readFile(join(getScreenshotsDir(), decoded));
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" },
  });
}

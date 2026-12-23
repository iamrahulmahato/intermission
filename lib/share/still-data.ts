import "server-only";
import { cacheLife } from "next/cache";
import type { Still } from "@/lib/media/resolve";
import { tmdbImageUrl } from "@/lib/media/tmdb-urls";

const MAX_BYTES = 5_000_000;

/**
 * Fetches a still on the server and returns it as a data URL for ImageResponse.
 * Server-side fetching avoids the cross-origin canvas problems a browser would
 * hit. Returns null on any failure, so the card falls back to the gradient.
 */
export async function getStillDataUrl(still: Still): Promise<string | null> {
  "use cache";
  if (still.source === "gradient") {
    cacheLife("max");
    return null;
  }

  const url = still.source === "tmdb" ? tmdbImageUrl(still.path, "backdrop", 1280) : still.src;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(jpeg|png)/.test(type)) {
      cacheLife("minutes");
      return null;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES) {
      cacheLife("days");
      return null;
    }
    cacheLife("days");
    return `data:${type.split(";")[0]};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    cacheLife("minutes");
    return null;
  }
}

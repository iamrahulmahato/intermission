import { getQuote } from "@/lib/quotes";
import { getQuoteView } from "@/lib/quotes/views";
import { renderQuoteCard } from "@/lib/share/card";
import { getStillDataUrl } from "@/lib/share/still-data";

const FORMATS = new Set(["post", "story"]);

/**
 * Download-ready share images: post (1080x1350) and story (1080x1920).
 * Rendered on the server so cross-origin stills never touch a browser canvas.
 */
export async function GET(_request: Request, context: RouteContext<"/q/[id]/share/[format]">) {
  const { id, format } = await context.params;
  if (!FORMATS.has(format)) return new Response("Unknown format", { status: 404 });

  const quote = getQuote(id);
  if (!quote) return new Response("Quote not found", { status: 404 });

  const view = await getQuoteView(quote);
  const still = await getStillDataUrl(view.still);
  const filename = `${view.titleSlug}-${format}.png`;

  return renderQuoteCard(view, still, format as "post" | "story", {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  });
}

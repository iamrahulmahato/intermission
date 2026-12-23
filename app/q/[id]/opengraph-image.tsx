import { getQuote } from "@/lib/quotes";
import { getQuoteView } from "@/lib/quotes/views";
import { CARD_SIZES, renderQuoteCard } from "@/lib/share/card";
import { getStillDataUrl } from "@/lib/share/still-data";
import { site } from "@/lib/site";

export const alt = `A quote on ${site.name}, shown like a film subtitle over a still`;
export const size = CARD_SIZES.og;
export const contentType = "image/png";

// Link previews are fetched by crawlers; let the CDN keep them instead of rendering each time.
const CACHE = { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" };

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) return renderQuoteCard(null, null, "og");
  const view = await getQuoteView(quote);
  const still = await getStillDataUrl(view.still);
  return renderQuoteCard(view, still, "og", CACHE);
}

import { CARD_SIZES, renderQuoteCard } from "@/lib/share/card";
import { fullTagline, site } from "@/lib/site";

export const alt = `${site.name}: ${fullTagline}`;
export const size = CARD_SIZES.og;
export const contentType = "image/png";

export default function Image() {
  return renderQuoteCard(null, null, "og");
}

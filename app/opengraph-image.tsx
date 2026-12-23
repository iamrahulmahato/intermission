import { CARD_SIZES, renderQuoteCard } from "@/lib/share/card";
import { site } from "@/lib/site";

export const alt = `${site.name}: ${site.taglineStart} ${site.taglineEnd}`;
export const size = CARD_SIZES.og;
export const contentType = "image/png";

export default function Image() {
  return renderQuoteCard(null, null, "og");
}

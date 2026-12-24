/** No Zod here, so client components can import it without bundling Zod. */
export const QUOTE_TYPES = ["movie", "series", "anime"] as const;
export type QuoteType = (typeof QUOTE_TYPES)[number];

export const TYPE_LABELS: Record<QuoteType, string> = {
  movie: "Movie",
  series: "Series",
  anime: "Anime",
};

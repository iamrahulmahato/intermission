/** Plain constants shared by server and client code. Kept free of Zod so it stays out of the browser bundle. */
export const QUOTE_TYPES = ["movie", "series", "anime"] as const;
export type QuoteType = (typeof QUOTE_TYPES)[number];

export const TYPE_LABELS: Record<QuoteType, string> = {
  movie: "Movie",
  series: "Series",
  anime: "Anime",
};

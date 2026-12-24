/**
 * Everything that names or describes the site lives here.
 * To go back to the working name, set `name` to "Second Act".
 */
export const site = {
  name: "Intermission",
  nameJa: "幕間",
  workingName: "Second Act",
  taglineStart: "Every story has a hard middle.",
  taglineEnd: "Yours isn't over.",
  description:
    "Comforting quotes from movies, series and anime for hard days. Pick what you're going through and sit with a line from a story you love.",
  helpline: {
    url: "https://findahelpline.com",
    name: "Find A Helpline",
  },
  tmdb: {
    url: "https://www.themoviedb.org",
    notice:
      "This product uses the TMDB API but is not endorsed or certified by TMDB.",
  },
  maker: {
    name: "Rahul",
    instagram: "iamrahulmahato",
    instagramUrl: "https://www.instagram.com/iamrahulmahato/",
  },
  /**
   * A few words from the maker, one shown per day on the home page and on the
   * end card. These are a first draft: replace them with your own.
   */
  makerNotes: [
    "You don't have to figure it all out tonight. Getting through today is enough.",
    "Rest isn't the same as giving up. Even the best stories have quiet scenes.",
    "Other people's highlight reels skip their hard middle. Yours is allowed to be messy.",
    "Slow progress is still progress. Nobody's timeline looks the same.",
    "It's okay to pause the movie for a while. The story will wait for you.",
    "Be as kind to yourself as you'd be to a friend watching this with you.",
    "Heavy feelings don't stay the same forever, even when it feels like they will.",
    "You made it here today. That counts for something.",
  ],
} as const;

export const fullTagline = `${site.taglineStart} ${site.taglineEnd}`;

/**
 * The absolute base URL, used for share links and Open Graph images.
 * Order: SITE_URL, then Vercel's production domain, then the preview URL.
 */
export function getSiteUrl(): URL {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return new URL(explicit);

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return new URL(`https://${production}`);

  const preview = process.env.VERCEL_URL?.trim();
  if (preview) return new URL(`https://${preview}`);

  return new URL("http://localhost:3000");
}

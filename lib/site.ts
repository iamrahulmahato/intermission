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

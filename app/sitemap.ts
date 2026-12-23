import type { MetadataRoute } from "next";
import { MOODS } from "@/lib/moods";
import { allQuotes, allTitles } from "@/lib/quotes";
import { getSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const url = (path: string) => new URL(path, base).toString();
  return [
    { url: url("/"), priority: 1 },
    ...MOODS.map((mood) => ({ url: url(`/mood/${mood.slug}`), priority: 0.9 })),
    { url: url("/titles"), priority: 0.6 },
    ...allTitles.map((title) => ({ url: url(`/titles/${title.slug}`), priority: 0.5 })),
    ...allQuotes.map((quote) => ({ url: url(`/q/${quote.id}`), priority: 0.4 })),
    { url: url("/help"), priority: 0.7 },
    { url: url("/about"), priority: 0.3 },
  ];
}

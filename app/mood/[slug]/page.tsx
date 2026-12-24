import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, breadcrumbList } from "@/components/json-ld";
import { QuotePlayer } from "@/components/quote-player";
import { StageFallback } from "@/components/stage-fallback";
import { makerNoteFor } from "@/lib/maker-note";
import { MOODS, getMood, moodNumber, type MoodSlug } from "@/lib/moods";
import { getQuotesForMood } from "@/lib/quotes";
import { getQuoteViews } from "@/lib/quotes/views";
import { pickForDay } from "@/lib/select/daily";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return MOODS.map((mood) => ({ slug: mood.slug }));
}

/** The opening quote rotates daily, so the cache refreshes hourly. */
async function getMoodData(slug: MoodSlug) {
  "use cache";
  cacheLife("hours");
  const quotes = getQuotesForMood(slug);
  const views = await getQuoteViews(quotes);
  const now = new Date();
  const opening = pickForDay(quotes, now, slug);
  const makerNote = makerNoteFor(now, MOODS.findIndex((mood) => mood.slug === slug));
  return { views, openingId: opening?.id ?? null, makerNote };
}

export async function generateMetadata({ params }: PageProps<"/mood/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const mood = getMood(slug);
  if (!mood) return {};
  return {
    title: `${mood.label} quotes from movies, series and anime`,
    description: `${mood.line} Comforting lines from movies, series and anime for when you feel this way.`,
    alternates: { canonical: `/mood/${mood.slug}` },
  };
}

async function MoodStage({ params }: { params: PageProps<"/mood/[slug]">["params"] }) {
  const { slug } = await params;
  const mood = getMood(slug);
  if (!mood) notFound();

  const { views, openingId, makerNote } = await getMoodData(mood.slug);

  return (
    <>
      <JsonLd
        data={breadcrumbList([
          { name: site.name, path: "/" },
          { name: mood.label, path: `/mood/${mood.slug}` },
        ])}
      />
      <QuotePlayer
        mood={{ ...mood, number: moodNumber(mood.slug) }}
        quotes={views}
        openingId={openingId}
        makerNote={makerNote}
        showDevBadges={process.env.NODE_ENV === "development"}
      />
    </>
  );
}

export default function MoodPage({ params }: PageProps<"/mood/[slug]">) {
  return (
    <Suspense fallback={<StageFallback label="Finding a quote for you" />}>
      <MoodStage params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuotePlayer } from "@/components/quote-player";
import { StageFallback } from "@/components/stage-fallback";
import { makerNoteFor } from "@/lib/maker-note";
import { MOODS, getMood, isMoodSlug, moodNumber, type MoodSlug } from "@/lib/moods";
import { getQuotesForMood } from "@/lib/quotes";
import { getQuoteViews } from "@/lib/quotes/views";
import { pickForDay } from "@/lib/select/daily";

export function generateStaticParams() {
  return MOODS.map((mood) => ({ slug: mood.slug }));
}

/** Quotes and media for a mood. The opening quote rotates daily, so this refreshes hourly. */
async function getMoodData(slug: MoodSlug) {
  "use cache";
  cacheLife("hours");
  const quotes = getQuotesForMood(slug);
  const views = await getQuoteViews(quotes);
  const now = new Date();
  const opening = pickForDay(quotes, now, slug);
  const note = makerNoteFor(now, MOODS.findIndex((mood) => mood.slug === slug));
  return { views, openingId: opening?.id ?? null, note };
}

export async function generateMetadata({ params }: PageProps<"/mood/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const mood = getMood(slug);
  if (!mood) return {};
  return {
    title: mood.label,
    description: `${mood.line} Comforting lines from movies, series and anime for when you feel this way.`,
    alternates: { canonical: `/mood/${mood.slug}` },
  };
}

async function MoodStage({ params }: { params: PageProps<"/mood/[slug]">["params"] }) {
  const { slug } = await params;
  if (!isMoodSlug(slug)) notFound();
  const mood = getMood(slug);
  if (!mood) notFound();

  const { views, openingId, note } = await getMoodData(slug);

  return (
    <QuotePlayer
      mood={{ ...mood, number: moodNumber(slug) }}
      quotes={views}
      openingId={openingId}
      note={note}
      showDevBadges={process.env.NODE_ENV === "development"}
    />
  );
}

export default function MoodPage({ params }: PageProps<"/mood/[slug]">) {
  return (
    <Suspense fallback={<StageFallback label="Finding a quote for you" />}>
      <MoodStage params={params} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, absoluteUrl, breadcrumbList } from "@/components/json-ld";
import { SingleQuote } from "@/components/single-quote";
import { StageFallback } from "@/components/stage-fallback";
import { allQuotes, getQuote } from "@/lib/quotes";
import { getQuoteView } from "@/lib/quotes/views";
import { site } from "@/lib/site";

export function generateStaticParams() {
  // Cache Components needs at least one param; an unknown id simply 404s.
  return allQuotes.length > 0 ? allQuotes.map((quote) => ({ id: quote.id })) : [{ id: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/q/[id]">): Promise<Metadata> {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) return {};
  const title = `${quote.character} quote from ${quote.title} (${quote.year})`;
  const description = quote.spoiler
    ? `A line from ${quote.title}. It has a spoiler, so it stays hidden until you open it.`
    : `“${quote.text}”`;
  return {
    title,
    description,
    alternates: { canonical: `/q/${quote.id}` },
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function QuoteStage({ params }: { params: PageProps<"/q/[id]">["params"] }) {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) notFound();
  const view = await getQuoteView(quote);
  const isFilm = quote.type === "movie" || quote.tmdb?.mediaType === "movie";
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Quotation",
          // Spoilers stay out of the markup, as they stay out of the page description.
          ...(quote.spoiler ? {} : { text: quote.text }),
          spokenByCharacter: { "@type": "Person", name: quote.character },
          isPartOf: { "@type": isFilm ? "Movie" : "TVSeries", name: quote.title, datePublished: String(quote.year) },
          url: absoluteUrl(`/q/${quote.id}`),
        }}
      />
      <JsonLd
        data={breadcrumbList([
          { name: site.name, path: "/" },
          { name: "Titles", path: "/titles" },
          { name: `${quote.title} (${quote.year})`, path: `/titles/${view.titleSlug}` },
          { name: `${quote.character} quote`, path: `/q/${quote.id}` },
        ])}
      />
      <SingleQuote
        quote={view}
        ids={allQuotes.map((q) => q.id)}
        showDevBadge={process.env.NODE_ENV === "development"}
      />
    </>
  );
}

export default function QuotePage({ params }: PageProps<"/q/[id]">) {
  return (
    <Suspense fallback={<StageFallback />}>
      <QuoteStage params={params} />
    </Suspense>
  );
}

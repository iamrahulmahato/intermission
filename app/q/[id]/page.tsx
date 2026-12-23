import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SingleQuote } from "@/components/single-quote";
import { StageFallback } from "@/components/stage-fallback";
import { allQuotes, getQuote } from "@/lib/quotes";
import { getQuoteView } from "@/lib/quotes/views";

export function generateStaticParams() {
  // Cache Components needs at least one param; an unknown id simply 404s.
  return allQuotes.length > 0 ? allQuotes.map((quote) => ({ id: quote.id })) : [{ id: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/q/[id]">): Promise<Metadata> {
  const { id } = await params;
  const quote = getQuote(id);
  if (!quote) return {};
  const title = `${quote.character}, ${quote.title} (${quote.year})`;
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
  return (
    <SingleQuote
      quote={view}
      ids={allQuotes.map((q) => q.id)}
      showDevBadge={process.env.NODE_ENV === "development"}
    />
  );
}

export default function QuotePage({ params }: PageProps<"/q/[id]">) {
  return (
    <Suspense fallback={<StageFallback />}>
      <QuoteStage params={params} />
    </Suspense>
  );
}

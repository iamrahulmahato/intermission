import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd, breadcrumbList } from "@/components/json-ld";
import { QuoteCard } from "@/components/quote-card";
import { StillImage } from "@/components/still-image";
import { allTitles, getQuotesForTitle, getTitle } from "@/lib/quotes";
import { TYPE_LABELS } from "@/lib/quotes/types";
import { getQuoteViews, getTitleViews } from "@/lib/quotes/views";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return allTitles.length > 0 ? allTitles.map((title) => ({ slug: title.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/titles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const title = getTitle(slug);
  if (!title) return {};
  const count = title.quoteIds.length;
  return {
    title: `Quotes from ${title.title} (${title.year})`,
    description: `${count === 1 ? "A comforting line" : `${count} comforting lines`} from ${title.title}.`,
    alternates: { canonical: `/titles/${title.slug}` },
  };
}

async function TitleStage({ params }: { params: PageProps<"/titles/[slug]">["params"] }) {
  const { slug } = await params;
  const ref = getTitle(slug);
  if (!ref) notFound();
  const [[title], quotes] = await Promise.all([getTitleViews([ref]), getQuoteViews(getQuotesForTitle(slug))]);
  const dev = process.env.NODE_ENV === "development";

  return (
    <>
      <JsonLd
        data={breadcrumbList([
          { name: site.name, path: "/" },
          { name: "Titles", path: "/titles" },
          { name: `${title.title} (${title.year})`, path: `/titles/${title.slug}` },
        ])}
      />
      <header className="relative isolate overflow-hidden">
        <StillImage
          still={title.still}
          accent={title.accent}
          title={title.title}
          year={title.year}
          priority
          className="-z-10"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(13_12_11/0.4)_0%,rgb(13_12_11/0.75)_55%,rgb(13_12_11/1)_100%)]" />
        <div className="mx-auto flex max-w-3xl items-end gap-5 px-4 pb-10 pt-32 sm:px-6 sm:pt-48">
          <div className="relative hidden h-44 w-30 shrink-0 overflow-hidden rounded-xl border border-line shadow-2xl min-[420px]:block" style={{ backgroundColor: title.accent }}>
            {title.poster ? (
              <Image
                src={title.poster.src}
                alt={`Poster for ${title.title} (${title.year})`}
                fill
                sizes="120px"
                unoptimized={title.poster.source !== "tmdb"}
                className="object-cover"
              />
            ) : null}
          </div>
          <div className="min-w-0">
            <p className="slate text-bone-dim">
              {TYPE_LABELS[title.type]} · {title.year}
            </p>
            <h1 className="mt-2 text-balance font-display text-4xl leading-none sm:text-5xl">{title.title}</h1>
            {title.tagline ? <p className="mt-3 max-w-lg italic text-bone-dim">{title.tagline}</p> : null}
            {title.infoLink ? (
              <a
                href={title.infoLink.href}
                rel="noreferrer"
                className="mt-4 inline-flex min-h-11 items-center text-sm text-bone underline decoration-line underline-offset-4 hover:decoration-bone"
              >
                {title.infoLink.label}
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <section aria-label={`Quotes from ${title.title}`} className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <ul className="space-y-6">
          {quotes.map((quote) => (
            <li key={quote.id}>
              <QuoteCard quote={quote} showDevBadge={dev} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function TitlePage({ params }: PageProps<"/titles/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60svh] max-w-3xl" aria-hidden="true" />}>
      <TitleStage params={params} />
    </Suspense>
  );
}

import Image from "next/image";
import type { Poster } from "@/lib/media/resolve";
import { TYPE_LABELS, type QuoteType } from "@/lib/quotes/types";
import { site } from "@/lib/site";

type Props = {
  title: string;
  year: number;
  type: QuoteType;
  poster: Poster;
  tagline: string | null;
  infoLink: { href: string; label: string } | null;
  accent: string;
  headingLevel?: "h2" | "h3";
};

/** "Watch it when you're ready", styled as a cinema ticket stub. */
export function WatchCard({ title, year, type, poster, tagline, infoLink, accent, headingLevel = "h2" }: Props) {
  const Heading = headingLevel;
  return (
    <section className="ticket relative mx-auto flex w-full max-w-xl overflow-hidden rounded-2xl bg-bone text-ink shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]">
      <div className="flex min-w-0 flex-1 gap-4 p-4">
        <div
          className="relative h-24 w-16 shrink-0 overflow-hidden rounded-md"
          style={{ backgroundColor: accent }}
        >
          {poster ? (
            <Image
              src={poster.src}
              alt={`Poster for ${title} (${year})`}
              fill
              sizes="64px"
              loading="lazy"
              unoptimized={poster.source !== "tmdb"}
              className="object-cover"
            />
          ) : (
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-2xl text-ink/70">
              {title.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <Heading className="slate text-[0.65rem] text-ink/70">Watch it when you&apos;re ready</Heading>
          <p className="mt-1 font-display text-lg leading-tight">{title}</p>
          <p className="text-sm text-ink/75">
            {year} · {TYPE_LABELS[type]}
          </p>
          {tagline ? <p className="mt-1 line-clamp-2 text-sm italic text-ink/80">{tagline}</p> : null}
        </div>
      </div>
      <div className="flex w-[28%] shrink-0 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-ink/25 p-3 text-center">
        <span className="slate text-[0.6rem] text-ink/70">Admit one</span>
        <span lang="ja" aria-hidden="true" className="whitespace-nowrap font-display text-xl text-[#a63f1c]">
          {site.nameJa}
        </span>
        {infoLink ? (
          <a
            href={infoLink.href}
            className="mt-1 inline-flex min-h-11 items-center text-xs font-bold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink"
            rel="noreferrer"
          >
            Where to watch
            <span className="sr-only">: {infoLink.label}</span>
          </a>
        ) : null}
      </div>
    </section>
  );
}

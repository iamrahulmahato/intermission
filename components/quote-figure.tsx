"use client";

import { useState, type CSSProperties } from "react";
import { TYPE_LABELS } from "@/lib/quotes/schema";
import type { QuoteView } from "@/lib/quotes/views";

type Size = "lg" | "md" | "sm";

const sizeClass: Record<Size, string> = {
  lg: "text-[clamp(1.5rem,1.05rem+2.3vw,2.6rem)] leading-[1.32]",
  md: "text-[clamp(1.25rem,1rem+1.2vw,1.75rem)] leading-[1.36]",
  sm: "text-lg leading-snug",
};

/** Splits into words so they can fade in one after another, like a subtitle being spoken. */
function SubtitleWords({ text }: { text: string }) {
  const parts = text.split(/(\s+)/);
  const wordCount = parts.filter((part) => part.trim()).length;
  const step = Math.max(14, Math.min(45, Math.round(1400 / Math.max(1, wordCount))));
  let index = 0;
  return (
    <span aria-hidden="true" style={{ "--word-step": `${step}ms` } as CSSProperties}>
      {parts.map((part, i) =>
        part.trim() ? (
          <span key={i} className="subtitle-word" style={{ "--i": index++ } as CSSProperties}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
}

function QuoteBody({ quote, animate }: { quote: QuoteView; animate: boolean }) {
  return (
    <>
      <span className="sr-only select-none">{quote.text}</span>
      {animate ? <SubtitleWords text={quote.text} /> : <span aria-hidden="true">{quote.text}</span>}
    </>
  );
}

function SpoilerGate({ quote, size, onReveal }: { quote: QuoteView; size: Size; onReveal: () => void }) {
  return (
    <button
      type="button"
      onClick={onReveal}
      className="group relative block w-full rounded-2xl text-center"
      aria-label={`This quote from ${quote.title} has a spoiler. Show it.`}
    >
      <span aria-hidden="true" className={`spoiler-blur block font-medium ${sizeClass[size]}`}>
        {quote.text}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="rounded-full border border-bone/30 bg-ink/80 px-4 py-2 text-sm text-bone shadow-lg transition-transform group-hover:-translate-y-0.5">
          <span className="slate mr-2 text-amber">Spoiler</span>Tap to read
        </span>
      </span>
    </button>
  );
}

export function Credit({ quote, showDevBadge }: { quote: QuoteView; showDevBadge: boolean }) {
  const translation =
    quote.translation === "sub" ? "English sub" : quote.translation === "dub" ? "English dub" : null;
  return (
    <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-bone-dim sm:text-base">
      <span className="text-bone">
        <span aria-hidden="true">— </span>
        {quote.character}
      </span>
      <span aria-hidden="true">·</span>
      <span>
        <cite className="not-italic text-bone">{quote.title}</cite> ({quote.year})
      </span>
      <span className="slate rounded-full border border-line px-2 py-0.5 text-[0.65rem] text-bone-dim">
        {TYPE_LABELS[quote.type]}
        {translation ? ` · ${translation}` : ""}
      </span>
      {showDevBadge && !quote.verified ? (
        <span className="slate rounded-full bg-amber/15 px-2 py-0.5 text-[0.65rem] text-amber">unverified</span>
      ) : null}
    </figcaption>
  );
}

type FigureProps = {
  quote: QuoteView;
  size?: Size;
  animate?: boolean;
  showDevBadge?: boolean;
  showContext?: boolean;
};

/** A quote styled like a film subtitle, in a blockquote with a cited title. */
export function QuoteFigure({
  quote,
  size = "lg",
  animate = true,
  showDevBadge = false,
  showContext = false,
}: FigureProps) {
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const hidden = quote.spoiler && revealedId !== quote.id;

  return (
    <figure className="mx-auto w-full max-w-3xl text-center">
      <blockquote>
        {hidden ? (
          <SpoilerGate quote={quote} size={size} onReveal={() => setRevealedId(quote.id)} />
        ) : (
          <p
            className={`text-balance font-medium text-bone [text-shadow:0_1px_18px_rgb(0_0_0/0.75)] ${sizeClass[size]}`}
          >
            <span aria-hidden="true" lang="ja" className="mr-1 inline-block -translate-y-[0.45em] font-display text-[0.6em] text-ember">
              「
            </span>
            <QuoteBody quote={quote} animate={animate} />
            <span aria-hidden="true" lang="ja" className="ml-1 inline-block translate-y-[0.35em] font-display text-[0.6em] text-ember">
              」
            </span>
          </p>
        )}
      </blockquote>
      <Credit quote={quote} showDevBadge={showDevBadge} />
      {showContext && quote.context ? (
        <p className="mx-auto mt-2 max-w-xl text-sm text-bone-faint">{quote.context}</p>
      ) : null}
    </figure>
  );
}

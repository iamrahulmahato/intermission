"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { QuoteView } from "@/lib/quotes/views";
import { NextIcon } from "./icons";
import { CopyButton, SaveButton, ShareButton } from "./quote-actions";
import { QuoteFigure } from "./quote-figure";
import { StillImage } from "./still-image";

type Props = { quote: QuoteView; showDevBadge?: boolean; extraAction?: ReactNode };

/** A quote in a list: a wide still on top, the subtitle below, and the usual actions. */
export function QuoteCard({ quote, showDevBadge = false, extraAction }: Props) {
  return (
    <article className="overflow-hidden rounded-[1.75rem] border border-line bg-ink-2">
      <div className="relative aspect-[21/9]">
        <StillImage
          still={quote.still}
          accent={quote.accent}
          title={quote.title}
          year={quote.year}
          sizes="(min-width: 768px) 720px, 100vw"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgb(22_20_18/0.95)_100%)]" />
      </div>
      <div className="px-5 pb-5 pt-2 sm:px-8 sm:pb-7">
        <QuoteFigure quote={quote} size="sm" animate={false} showDevBadge={showDevBadge} />
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Link
            href={`/q/${encodeURIComponent(quote.id)}`}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber px-5 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)]"
          >
            Open
            <NextIcon className="size-5" />
            <span className="sr-only">: {quote.character}, {quote.title}</span>
          </Link>
          <SaveButton quote={quote} />
          <ShareButton quote={quote} />
          <CopyButton quote={quote} />
          {extraAction}
        </div>
      </div>
    </article>
  );
}

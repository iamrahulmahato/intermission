"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMood } from "@/lib/moods";
import type { QuoteView } from "@/lib/quotes/views";
import { ShuffleIcon } from "./icons";
import { Letterbox } from "./letterbox";
import { CopyButton, SaveButton, ShareButton, secondaryButton } from "./quote-actions";
import { QuoteFigure } from "./quote-figure";
import { StillImage } from "./still-image";
import { WatchCard } from "./watch-card";

const SCRIM =
  "linear-gradient(180deg, rgb(13 12 11 / 0.7) 0%, rgb(13 12 11 / 0.15) 20%, rgb(13 12 11 / 0.1) 34%, rgb(13 12 11 / 0.78) 54%, rgb(13 12 11 / 0.93) 70%, rgb(13 12 11 / 0.97) 100%)";

type Props = { quote: QuoteView; ids: readonly string[]; showDevBadge: boolean };

/** One quote on its own page: the shareable permalink view. */
export function SingleQuote({ quote, ids, showDevBadge }: Props) {
  const router = useRouter();
  const surprise = () => {
    const others = ids.filter((id) => id !== quote.id);
    const pool = others.length > 0 ? others : ids;
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (id) router.push(`/q/${encodeURIComponent(id)}`);
  };

  return (
    <div className="relative">
      <div className="fixed inset-0 z-0">
        <StillImage
          still={quote.still}
          accent={quote.accent}
          title={quote.title}
          year={quote.year}
          priority
          kenBurns
          seed={quote.id}
        />
        <div aria-hidden="true" className="absolute inset-0" style={{ background: SCRIM }} />
      </div>
      <Letterbox cue={quote.id} />

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4.75rem)] max-w-6xl flex-col px-4 pb-10 sm:px-6">
        <div className="pt-4 sm:pt-8">
          <p className="slate text-bone-faint">A line from {quote.title}</p>
          <nav aria-label="Moods for this quote" className="mt-3">
            <ul className="flex flex-wrap gap-2">
              {quote.moods.map((slug) => {
                const mood = getMood(slug);
                if (!mood) return null;
                return (
                  <li key={slug}>
                    <Link
                      href={`/mood/${slug}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-ink/60 px-3 text-sm text-bone-dim backdrop-blur-sm hover:border-bone/40 hover:text-bone"
                    >
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: mood.color }} />
                      {mood.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="min-h-[24svh] flex-1" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <QuoteFigure quote={quote} showDevBadge={showDevBadge} showContext />
        </motion.div>

        {quote.source?.url ? (
          <p className="mt-3 text-center text-xs text-bone-faint">
            Found on{" "}
            <a href={quote.source.url} rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-bone">
              {quote.source.name}
            </a>
            {quote.source.license ? ` (${quote.source.license})` : ""}
          </p>
        ) : null}

        <div className="mx-auto mt-8 grid w-full max-w-md gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
          <motion.button
            type="button"
            onClick={surprise}
            whileTap={{ scale: 0.94 }}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber px-6 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)]"
          >
            <ShuffleIcon className="size-5" />
            Surprise me again
          </motion.button>
          <div className="grid grid-cols-3 gap-2 sm:contents">
            <SaveButton quote={quote} />
            <ShareButton quote={quote} />
            <CopyButton quote={quote} />
          </div>
          <Link href={`/titles/${quote.titleSlug}`} className={secondaryButton}>
            More from {quote.title}
          </Link>
        </div>

        <div className="mt-10">
          <WatchCard
            title={quote.title}
            year={quote.year}
            type={quote.type}
            poster={quote.poster}
            tagline={quote.tagline}
            infoLink={quote.infoLink}
            accent={quote.accent}
          />
        </div>
      </div>
    </div>
  );
}

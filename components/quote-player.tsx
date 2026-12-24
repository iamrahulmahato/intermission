"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo } from "react";
import type { MoodSlug } from "@/lib/moods";
import type { QuoteView } from "@/lib/quotes/views";
import {
  canGoPrevious,
  changeFilter,
  currentId,
  goNext,
  goPrevious,
  restart,
  type TypeFilter,
} from "@/lib/select/player";
import { useFavorites } from "@/lib/storage/favorites";
import { usePlayerState } from "@/lib/storage/player";
import { EndCard } from "./end-card";
import { HelpLink } from "./help-link";
import { NextIcon, PrevIcon } from "./icons";
import { Letterbox } from "./letterbox";
import { CopyButton, SaveButton, ShareButton, secondaryButton } from "./quote-actions";
import { QuoteFigure } from "./quote-figure";
import { StillImage } from "./still-image";
import { TypeFilterControl } from "./type-filter";
import { WatchCard } from "./watch-card";

export type PlayerMood = {
  slug: MoodSlug;
  label: string;
  line: string;
  ja: string;
  color: string;
  number: string;
};

type Props = {
  mood: PlayerMood;
  quotes: QuoteView[];
  openingId: string | null;
  /** Today's few words from the maker, shown on the end card. */
  note: string;
  showDevBadges: boolean;
};

const ease = [0.22, 1, 0.36, 1] as const;

const SCRIM =
  "linear-gradient(180deg, rgb(13 12 11 / 0.7) 0%, rgb(13 12 11 / 0.15) 20%, rgb(13 12 11 / 0.1) 34%, rgb(13 12 11 / 0.78) 54%, rgb(13 12 11 / 0.93) 70%, rgb(13 12 11 / 0.97) 100%)";

function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest("input, textarea, select, [contenteditable='true'], [popover]"))
  );
}

function countByType(quotes: readonly QuoteView[]): Record<TypeFilter, number> {
  return {
    all: quotes.length,
    movie: quotes.filter((quote) => quote.type === "movie").length,
    series: quotes.filter((quote) => quote.type === "series").length,
    anime: quotes.filter((quote) => quote.type === "anime").length,
  };
}

export function QuotePlayer({ mood, quotes, openingId, note, showDevBadges }: Props) {
  const [state, update] = usePlayerState(mood.slug, openingId);
  const { toggle } = useFavorites();

  const byId = useMemo(() => new Map(quotes.map((quote) => [quote.id, quote])), [quotes]);
  const counts = useMemo(() => countByType(quotes), [quotes]);
  const poolFor = useCallback(
    (filter: TypeFilter) =>
      quotes.filter((quote) => filter === "all" || quote.type === filter).map((quote) => quote.id),
    [quotes],
  );
  const pool = useMemo(() => poolFor(state.filter), [poolFor, state.filter]);

  const storedId = currentId(state);
  const current = state.ended
    ? null
    : ((storedId ? byId.get(storedId) : undefined) ??
      byId.get(openingId ?? "") ??
      byId.get(pool[0] ?? "") ??
      null);

  const next = useCallback(() => update((s) => goNext(s, pool, Math.random)), [update, pool]);
  const previous = useCallback(() => update((s) => goPrevious(s, pool)), [update, pool]);
  const startOver = useCallback(() => update((s) => restart(s, pool, Math.random)), [update, pool]);
  const setFilter = useCallback(
    (filter: TypeFilter) => update((s) => changeFilter(s, filter, poolFor(filter), Math.random)),
    [update, poolFor],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isInteractiveTarget(event.target)) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      } else if ((event.key === "s" || event.key === "S") && current) {
        toggle(current.id);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [next, previous, toggle, current]);

  const onDragEnd = (_event: unknown, info: PanInfo) => {
    if (info.offset.x < -70 || info.velocity.x < -650) next();
    else if (info.offset.x > 70 || info.velocity.x > 650) previous();
  };

  const seenSet = new Set(state.seen);
  const seenInPool = pool.filter((id) => seenSet.has(id)).length;
  const hasPrevious = canGoPrevious(state, pool);

  return (
    <div className="relative">
      <div className="fixed inset-0 z-0">
        <AnimatePresence initial={false}>
          {current ? (
            <motion.div
              key={current.id}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease }}
            >
              <StillImage
                still={current.still}
                accent={current.accent}
                title={current.title}
                year={current.year}
                priority={current.id === openingId}
                kenBurns
                seed={current.id}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
        <div aria-hidden="true" className="absolute inset-0" style={{ background: SCRIM }} />
      </div>
      <Letterbox cue={current?.id ?? "end"} />

      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4.75rem)] max-w-6xl flex-col px-4 pb-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pt-4 sm:pt-8">
          <div>
            <p className="slate" style={{ color: mood.color }}>
              No.{mood.number} ·{" "}
              <span lang="ja" aria-hidden="true">
                {mood.ja}
              </span>
            </p>
            <h1 className="mt-1 font-display text-3xl leading-none sm:text-5xl">{mood.label}</h1>
            <p className="mt-2 max-w-md text-sm text-bone-dim sm:text-base">
              {mood.line} <span className="text-bone">It&apos;s okay to feel this way.</span>
            </p>
          </div>
          {quotes.length > 0 ? (
            <TypeFilterControl value={state.filter} counts={counts} onChange={setFilter} />
          ) : null}
        </div>

        <div className="min-h-[26svh] flex-1" />

        {quotes.length === 0 ? (
          <EmptyMood label={mood.label} />
        ) : state.ended || !current ? (
          <EndCard moodLabel={mood.label} note={note} onBack={previous} onRestart={startOver} />
        ) : (
          <>
            <div aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  drag="x"
                  dragSnapToOrigin
                  dragElastic={0.18}
                  onDragEnd={onDragEnd}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.45, ease }}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <QuoteFigure quote={current} showDevBadge={showDevBadges} />
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="slate mt-6 text-center text-bone-faint">
              {String(seenInPool).padStart(2, "0")} / {String(pool.length).padStart(2, "0")}
              <span className="sr-only"> quotes seen in this mood</span>
            </p>

            <div className="mx-auto mt-4 grid w-full max-w-md gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center">
              <div className="grid grid-cols-[3rem_1fr] gap-2 sm:contents">
                <motion.button
                  type="button"
                  onClick={previous}
                  disabled={!hasPrevious}
                  whileTap={{ scale: 0.92 }}
                  className={`${secondaryButton} w-12 px-0 disabled:pointer-events-none disabled:opacity-40`}
                >
                  <PrevIcon className="size-5" />
                  <span className="sr-only">Previous quote</span>
                </motion.button>
                <motion.button
                  type="button"
                  onClick={next}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber px-6 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] hover:-translate-y-px"
                >
                  Another one
                  <NextIcon className="size-5" />
                </motion.button>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:contents">
                <SaveButton quote={current} />
                <ShareButton quote={current} />
                <CopyButton quote={current} />
              </div>
            </div>
            <p className="mt-3 hidden text-center text-xs text-bone-faint sm:block">
              Use ← and → to move between quotes, and S to save. On a phone, swipe.
            </p>

            <div className="mt-10">
              <WatchCard
                title={current.title}
                year={current.year}
                type={current.type}
                poster={current.poster}
                tagline={current.tagline}
                infoLink={current.infoLink}
                accent={current.accent}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function EmptyMood({ label }: { label: string }) {
  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-line bg-ink-2/90 p-6 text-center backdrop-blur-md">
      <h2 className="font-display text-2xl">Nothing here yet.</h2>
      <p className="mt-2 text-bone-dim">
        Quotes for {label.toLowerCase()} are still on their way. Another feeling might be close enough for
        tonight.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link href="/#moods" className={secondaryButton}>
          Pick another mood
        </Link>
        <HelpLink />
      </div>
    </section>
  );
}

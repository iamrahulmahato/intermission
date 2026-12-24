"use client";

import Link from "next/link";
import { site } from "@/lib/site";
import { useFavorites } from "@/lib/storage/favorites";
import { HelpLink } from "./help-link";
import { HeartIcon } from "./icons";
import { PopAndFizz } from "./pop-and-fizz";
import { secondaryButton } from "./quote-actions";

type Props = {
  moodLabel: string;
  /** Today's few words from the maker. */
  note: string;
  onBack: () => void;
  onRestart: () => void;
};

/** Shown after the last quote of a mood: no dead end, a few gentle ways forward. */
export function EndCard({ moodLabel, note, onBack, onRestart }: Props) {
  const { ids } = useFavorites();

  return (
    <section
      aria-labelledby="end-card-title"
      className="mx-auto w-full max-w-xl rounded-[2rem] border border-line bg-ink-2/90 p-6 text-center shadow-2xl backdrop-blur-md sm:p-8"
    >
      <PopAndFizz className="mx-auto -mt-2 w-56 sm:w-64" />
      <h2 id="end-card-title" className="mt-2 text-balance font-display text-2xl leading-tight sm:text-3xl">
        That&apos;s every quote for {moodLabel.toLowerCase()}, for now.
      </h2>
      <p className="mx-auto mt-3 max-w-sm text-bone-dim">
        It&apos;s okay to stay a while. Pop and Fizz aren&apos;t going anywhere.
      </p>

      <figure className="mx-auto mt-6 max-w-md rounded-2xl border border-line bg-ink/60 px-5 py-4 text-left">
        <blockquote>
          <p className="text-bone">{note}</p>
        </blockquote>
        <figcaption className="mt-2 flex items-center gap-1.5 text-sm text-bone-dim">
          <HeartIcon filled className="size-3.5 text-ember" />
          {site.maker.name} ·{" "}
          <a href={site.maker.instagramUrl} rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-bone">
            @{site.maker.instagram}
            <span className="sr-only"> on Instagram</span>
          </a>
        </figcaption>
      </figure>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {ids.length > 0 ? (
          <Link href="/favorites" className={secondaryButton}>
            Your saved quotes ({ids.length})
          </Link>
        ) : (
          <button type="button" onClick={onBack} className={secondaryButton}>
            Go back and save one
          </button>
        )}
        <Link href="/#moods" className={secondaryButton}>
          Try another mood
        </Link>
        <button type="button" onClick={onRestart} className={`${secondaryButton} sm:col-span-2`}>
          Start this mood again
        </button>
      </div>

      <div className="mt-6 flex justify-center">
        <HelpLink />
      </div>
    </section>
  );
}

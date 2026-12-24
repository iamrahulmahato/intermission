import Link from "next/link";
import type { CSSProperties } from "react";
import type { Mood } from "@/lib/moods";

type Props = { mood: Mood; number: string; wide?: boolean };

export function MoodCard({ mood, number, wide = false }: Props) {
  return (
    <Link
      href={`/mood/${mood.slug}`}
      style={{ "--mood": mood.color } as CSSProperties}
      className={`group @container relative flex min-h-40 overflow-hidden rounded-2xl border border-line bg-ink-2 p-3.5 transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-1 hover:-translate-y-1 hover:border-(--mood)/50 hover:shadow-[5px_5px_0_0_var(--mood)] active:translate-x-0 active:translate-y-0 active:scale-[0.97] active:shadow-none sm:min-h-44 sm:p-5 ${
        wide ? "flex-col justify-between gap-4 sm:min-h-36 sm:flex-row sm:items-end sm:gap-8" : "flex-col justify-between gap-4"
      }`}
    >
      <div className={`flex items-start justify-between gap-2 ${wide ? "sm:flex-col sm:justify-start sm:gap-3" : ""}`}>
        <span className="font-display text-2xl leading-none text-(--mood) sm:text-3xl">{number}</span>
        <span lang="ja" aria-hidden="true" className="slate hidden text-bone-faint min-[380px]:inline">
          {mood.ja}
        </span>
      </div>
      <div className={`relative ${wide ? "sm:flex-1" : ""}`}>
        {/* 12.5cqi scales the title with the card, so "Overthinking" (7.7em wide) always fits. */}
        <h3
          className={`font-display leading-tight ${
            wide ? "text-xl sm:text-3xl" : "text-[length:min(1.125rem,12.5cqi)] sm:text-[length:min(1.5rem,12.5cqi)]"
          }`}
        >
          {mood.label}
        </h3>
        <p className="mt-1.5 text-[0.8125rem] leading-snug text-bone-dim sm:text-sm">{mood.line}</p>
      </div>
      <span
        aria-hidden="true"
        lang="ja"
        className="pointer-events-none absolute -bottom-6 -right-3 font-display text-8xl leading-none text-transparent opacity-60 transition-opacity duration-500 [-webkit-text-stroke:1px_rgb(240_236_230/0.1)] group-hover:opacity-100"
      >
        {mood.ja.slice(0, 1)}
      </span>
    </Link>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { TYPE_LABELS } from "@/lib/quotes/types";
import type { TitleView } from "@/lib/quotes/views";
import type { TypeFilter } from "@/lib/select/player";
import { TypeFilterControl } from "./type-filter";

function PosterCard({ title, index }: { title: TitleView; index: number }) {
  const count = title.quoteIds.length;
  return (
    <Link
      href={`/titles/${title.slug}`}
      className="group block rounded-2xl transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-y-1 active:scale-[0.97]"
    >
      <div
        className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-line shadow-[4px_4px_0_0_rgb(0_0_0/0.6)] transition-shadow group-hover:shadow-[5px_5px_0_0_var(--color-ember)]"
        style={{ backgroundColor: title.accent }}
      >
        {title.poster ? (
          <Image
            src={title.poster.src}
            alt={`Poster for ${title.title} (${title.year})`}
            fill
            sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw"
            loading={index < 4 ? "eager" : "lazy"}
            unoptimized={title.poster.source !== "tmdb"}
            className="object-cover"
          />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-ink/30 font-display text-6xl text-ink/60">
            {title.title.slice(0, 1)}
          </span>
        )}
        <span className="slate absolute right-2 top-2 rounded-md border border-ink bg-bone px-1.5 py-0.5 text-[0.6rem] text-ink">
          No.{String(index + 1).padStart(2, "0")} {TYPE_LABELS[title.type]}
        </span>
      </div>
      <div className="mt-3 px-1">
        <p className="font-display text-base leading-tight">{title.title}</p>
        <p className="mt-1 text-sm text-bone-dim">
          {title.year} · {count === 1 ? "1 quote" : `${count} quotes`}
        </p>
      </div>
    </Link>
  );
}

export function TitlesGrid({ titles }: { titles: TitleView[] }) {
  const [filter, setFilter] = useState<TypeFilter>("all");
  const counts = useMemo(
    () => ({
      all: titles.length,
      movie: titles.filter((t) => t.type === "movie").length,
      series: titles.filter((t) => t.type === "series").length,
      anime: titles.filter((t) => t.type === "anime").length,
    }),
    [titles],
  );
  const shown = filter === "all" ? titles : titles.filter((title) => title.type === filter);

  return (
    <>
      <TypeFilterControl value={filter} counts={counts} onChange={setFilter} />
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((title, index) => (
          <li key={title.slug}>
            <PosterCard title={title} index={index} />
          </li>
        ))}
      </ul>
    </>
  );
}

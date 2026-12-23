"use client";

import { useId } from "react";
import { TYPE_FILTERS, type TypeFilter } from "@/lib/select/player";

const LABELS: Record<TypeFilter, string> = {
  all: "All",
  movie: "Movies",
  series: "Series",
  anime: "Anime",
};

type Props = {
  value: TypeFilter;
  counts: Record<TypeFilter, number>;
  onChange: (filter: TypeFilter) => void;
};

/** All / Movies / Series / Anime, as a native radio group so arrow keys and screen readers just work. */
export function TypeFilterControl({ value, counts, onChange }: Props) {
  const name = useId();
  return (
    <fieldset className="inline-flex flex-wrap rounded-full border border-line bg-ink/70 p-1 backdrop-blur-sm">
      <legend className="sr-only">Show quotes from</legend>
      {TYPE_FILTERS.map((filter) => {
        const count = counts[filter];
        const disabled = filter !== "all" && count === 0;
        const checked = value === filter;
        return (
          <label
            key={filter}
            className={`inline-flex min-h-10 select-none items-center gap-1.5 rounded-full px-3 text-sm transition-colors has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-amber ${
              checked ? "bg-bone font-bold text-ink" : "text-bone-dim hover:text-bone"
            } ${disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"}`}
          >
            <input
              type="radio"
              name={name}
              value={filter}
              checked={checked}
              disabled={disabled}
              onChange={() => onChange(filter)}
              className="sr-only"
            />
            {LABELS[filter]}
            <span className={`text-xs ${checked ? "text-ink/70" : "text-bone-faint"}`}>{count}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

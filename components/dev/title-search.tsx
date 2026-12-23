"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { searchTitlesAction } from "@/app/dev/actions";
import type { TmdbSearchResult } from "@/lib/media/tmdb";
import { tmdbSrc } from "@/lib/media/tmdb-urls";
import { inputClass } from "./draft";

type Props = {
  initialQuery?: string;
  onPick: (result: TmdbSearchResult) => void;
};

/** Searches movies and TV on TMDB (anime series are TV entries there). */
export function TitleSearch({ initialQuery = "", onPick }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [pending, startTransition] = useTransition();

  const search = (value = query) => {
    startTransition(async () => {
      const result = await searchTitlesAction(value);
      setSearched(true);
      if (result.ok) {
        setResults(result.data);
        setError(null);
      } else {
        setResults([]);
        setError(result.error);
      }
    });
  };

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <label className="sr-only" htmlFor="title-search">
          Search TMDB
        </label>
        <input
          id="title-search"
          className={inputClass}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search a movie, series or anime"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-xl bg-bone px-4 font-bold text-ink disabled:opacity-60"
        >
          {pending ? "Searching…" : "Search"}
        </button>
      </form>

      {error ? <p className="mt-2 text-sm text-amber">{error}</p> : null}
      {searched && !error && results.length === 0 && !pending ? (
        <p className="mt-2 text-sm text-bone-faint">No results. Try the original title, or fill in the title and year below.</p>
      ) : null}

      {results.length > 0 ? (
        <ul className="mt-3 grid max-h-80 gap-2 overflow-y-auto pr-1">
          {results.map((result) => (
            <li key={`${result.mediaType}-${result.id}`}>
              <button
                type="button"
                onClick={() => {
                  onPick(result);
                  setResults([]);
                  setQuery(result.title);
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-line bg-ink p-2 text-left hover:border-amber/50"
              >
                <span className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md bg-ink-3">
                  {result.posterPath ? (
                    <Image src={tmdbSrc(result.posterPath, "poster")} alt="" fill sizes="44px" className="object-cover" />
                  ) : null}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{result.title}</span>
                  <span className="block text-xs text-bone-dim">
                    {result.year ?? "Year unknown"} · {result.mediaType === "tv" ? "TV" : "Movie"}
                    {result.originalTitle !== result.title ? ` · ${result.originalTitle}` : ""}
                  </span>
                  {result.looksLikeAnime ? (
                    <span className="slate mt-1 inline-block rounded-full bg-amber/15 px-2 py-0.5 text-[0.6rem] text-amber">
                      Looks like anime
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

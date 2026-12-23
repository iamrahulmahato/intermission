"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { backdropsAction, type BackdropOption } from "@/app/dev/actions";
import { tmdbSrc } from "@/lib/media/tmdb-urls";
import type { TmdbRef } from "@/lib/quotes/schema";

type Props = {
  tmdb: TmdbRef;
  value: string | null;
  onChange: (path: string | null) => void;
};

type LoadState = { key: string; options: BackdropOption[]; error: string | null };

/** Lets the owner pin one TMDB still to the quote, or leave it on automatic. */
export function BackdropPicker({ tmdb, value, onChange }: Props) {
  const key = `${tmdb.mediaType}-${tmdb.id}`;
  const [loaded, setLoaded] = useState<LoadState | null>(null);

  const { id, mediaType } = tmdb;
  useEffect(() => {
    let cancelled = false;
    backdropsAction({ id, mediaType }).then((result) => {
      if (cancelled) return;
      setLoaded({
        key: `${mediaType}-${id}`,
        options: result.ok ? result.data : [],
        error: result.ok ? null : result.error,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [id, mediaType]);

  const current = loaded?.key === key ? loaded : null;

  return (
    <fieldset>
      <legend className="slate mb-2 text-bone-dim">Still (optional)</legend>
      {!current ? <p className="text-sm text-bone-faint">Loading stills from TMDB…</p> : null}
      {current?.error ? <p className="text-sm text-amber">{current.error}</p> : null}
      {current && !current.error ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <button
            type="button"
            aria-pressed={value === null}
            onClick={() => onChange(null)}
            className={`flex aspect-video items-center justify-center rounded-lg border text-xs ${
              value === null ? "border-amber text-amber" : "border-line text-bone-dim"
            }`}
          >
            Pick automatically
          </button>
          {current.options.map((option) => (
            <button
              key={option.path}
              type="button"
              aria-pressed={value === option.path}
              onClick={() => onChange(option.path)}
              className={`relative aspect-video overflow-hidden rounded-lg border-2 ${
                value === option.path ? "border-amber" : "border-transparent"
              }`}
            >
              <Image src={tmdbSrc(option.path, "backdrop")} alt={`Still ${option.path}`} fill sizes="160px" className="object-cover" />
              {option.language ? (
                <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1 text-[0.6rem]">text: {option.language}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}

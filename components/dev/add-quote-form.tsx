"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addQuoteAction, findAniListAction } from "@/app/dev/actions";
import type { ScreenshotGroup } from "@/lib/dev/screenshots";
import type { TmdbSearchResult } from "@/lib/media/tmdb";
import { BackdropPicker } from "./backdrop-picker";
import { EMPTY_DRAFT, draftToInput, inputClass, labelClass, type QuoteDraft } from "./draft";
import { QuoteFields } from "./quote-fields";
import { ScreenshotPanel } from "./screenshot-panel";
import { TitleSearch } from "./title-search";

type Props = { groups: ScreenshotGroup[]; tmdbEnabled: boolean };

export function AddQuoteForm({ groups, tmdbEnabled }: Props) {
  const [draft, setDraft] = useState<QuoteDraft>(EMPTY_DRAFT);
  const [searchSeed, setSearchSeed] = useState({ key: 0, query: "" });
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string; id?: string } | null>(null);
  const [anilistNote, setAnilistNote] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const patch = (next: Partial<QuoteDraft>) => setDraft((current) => ({ ...current, ...next }));

  const pickTitle = async (result: TmdbSearchResult) => {
    const type = result.looksLikeAnime ? "anime" : result.mediaType === "tv" ? "series" : "movie";
    const translation = type === "anime" || (result.originalLanguage && result.originalLanguage !== "en") ? "sub" : null;
    patch({
      title: result.title,
      year: result.year ? String(result.year) : "",
      tmdb: { id: result.id, mediaType: result.mediaType },
      type,
      translation,
      backdropPath: null,
      anilistId: null,
    });
    setAnilistNote(null);
    if (type === "anime") {
      const found = await findAniListAction(result.title, result.year);
      if (found.ok && found.data) {
        patch({ anilistId: found.data.id });
        setAnilistNote(`AniList #${found.data.id}${found.data.color ? `, accent ${found.data.color}` : ""}`);
      } else {
        setAnilistNote(found.ok ? "No exact AniList match (that's fine)." : found.error);
      }
    }
  };

  const save = () => {
    startSaving(async () => {
      const result = await addQuoteAction(draftToInput(draft));
      if (result.ok) {
        setMessage({ tone: "ok", text: "Saved to data/quotes.json with verified: true.", id: result.data.id });
        // Keep the title so several quotes from one film are quick to add.
        setDraft((current) => ({ ...current, text: "", character: "", context: "", spoiler: false, moods: [], backdropPath: null }));
      } else {
        setMessage({ tone: "error", text: result.error });
      }
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <section aria-labelledby="shots-title" className="lg:sticky lg:top-4 lg:self-start">
        <h2 id="shots-title" className="mb-3 font-display text-xl">
          From your screenshots
        </h2>
        <ScreenshotPanel groups={groups} onUseTitle={(title) => setSearchSeed((s) => ({ key: s.key + 1, query: title }))} />
      </section>

      <section aria-labelledby="form-title" className="grid gap-6">
        <h2 id="form-title" className="font-display text-xl">
          The quote
        </h2>

        <div>
          <p className={labelClass}>Title</p>
          {tmdbEnabled ? (
            <TitleSearch key={searchSeed.key} initialQuery={searchSeed.query} onPick={pickTitle} />
          ) : (
            <p className="text-sm text-amber">Add TMDB_READ_TOKEN to .env.local to search titles. You can still type them below.</p>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_8rem]">
            <input
              aria-label="Title"
              className={inputClass}
              value={draft.title}
              onChange={(event) => patch({ title: event.target.value })}
              placeholder="Title"
            />
            <input
              aria-label="Year"
              className={inputClass}
              inputMode="numeric"
              value={draft.year}
              onChange={(event) => patch({ year: event.target.value.replace(/[^0-9]/g, "").slice(0, 4) })}
              placeholder="Year"
            />
          </div>
          <p className="mt-2 text-xs text-bone-faint">
            {draft.tmdb ? `TMDB ${draft.tmdb.mediaType} #${draft.tmdb.id}` : "No TMDB entry picked (stills will be looked up by title)."}
            {anilistNote ? ` · ${anilistNote}` : ""}
            {draft.tmdb ? (
              <button type="button" className="ml-2 underline" onClick={() => patch({ tmdb: null, backdropPath: null })}>
                clear
              </button>
            ) : null}
          </p>
        </div>

        {draft.tmdb ? (
          <BackdropPicker tmdb={draft.tmdb} value={draft.backdropPath} onChange={(backdropPath) => patch({ backdropPath })} />
        ) : null}

        <QuoteFields draft={draft} onChange={patch} idPrefix="add" />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="min-h-12 rounded-full bg-amber px-6 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save quote"}
          </button>
          <p role="status" className={`text-sm ${message?.tone === "error" ? "text-amber" : "text-bone-dim"}`}>
            {message?.text}{" "}
            {message?.id ? (
              <Link href={`/q/${message.id}`} className="underline">
                See it
              </Link>
            ) : null}
          </p>
        </div>
      </section>
    </div>
  );
}

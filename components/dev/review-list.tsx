"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { approveCandidateAction, rejectCandidateAction } from "@/app/dev/actions";
import type { Candidate } from "@/lib/collector/candidate-schema";
import { draftToInput, inputClass, labelClass, type QuoteDraft } from "./draft";
import { QuoteFields } from "./quote-fields";
import { TitleSearch } from "./title-search";

function toDraft(candidate: Candidate): QuoteDraft {
  return {
    text: candidate.text,
    character: candidate.character,
    title: candidate.title,
    year: candidate.year ? String(candidate.year) : "",
    type: candidate.type ?? "movie",
    tmdb: candidate.tmdb,
    anilistId: candidate.anilistId,
    moods: candidate.moods,
    context: candidate.context,
    spoiler: candidate.spoiler,
    translation: candidate.translation ?? (candidate.type === "anime" ? "sub" : null),
    backdropPath: candidate.backdropPath,
  };
}

type Done = { kind: "approved"; id: string } | { kind: "rejected" };

function ReviewCard({ candidate, onDone }: { candidate: Candidate; onDone: (result: Done) => void }) {
  const [draft, setDraft] = useState(() => toDraft(candidate));
  const [checked, setChecked] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const patch = (next: Partial<QuoteDraft>) => setDraft((current) => ({ ...current, ...next }));

  const approve = () =>
    startTransition(async () => {
      const result = await approveCandidateAction({
        candidateId: candidate.id,
        quote: draftToInput(draft),
        wordingChecked: checked,
        source: candidate.source,
      });
      if (result.ok) onDone({ kind: "approved", id: result.data.id });
      else setError(result.error);
    });

  const reject = () =>
    startTransition(async () => {
      const result = await rejectCandidateAction(candidate.id);
      if (result.ok) onDone({ kind: "rejected" });
      else setError(result.error);
    });

  return (
    <article className="grid gap-5 rounded-3xl border border-line bg-ink-2 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-bone-faint">
        <span className="slate rounded-full border border-line px-2 py-0.5">{candidate.source.name}</span>
        {candidate.source.url ? (
          <a href={candidate.source.url} rel="noreferrer" className="underline">
            Source page
          </a>
        ) : null}
        {candidate.source.license ? <span>{candidate.source.license}</span> : null}
        <span className="ml-auto">Collected {candidate.collectedAt.slice(0, 10)}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className={labelClass} htmlFor={`${candidate.id}-title`}>
            Title
          </label>
          <input id={`${candidate.id}-title`} className={inputClass} value={draft.title} onChange={(e) => patch({ title: e.target.value })} />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${candidate.id}-year`}>
            Year
          </label>
          <input
            id={`${candidate.id}-year`}
            className={inputClass}
            inputMode="numeric"
            value={draft.year}
            onChange={(e) => patch({ year: e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })}
          />
        </div>
      </div>
      <div className="text-xs text-bone-faint">
        {draft.tmdb ? `TMDB ${draft.tmdb.mediaType} #${draft.tmdb.id}` : "No TMDB entry yet."}{" "}
        <button type="button" className="underline" onClick={() => setShowSearch((v) => !v)}>
          {showSearch ? "Hide search" : "Pick on TMDB"}
        </button>
      </div>
      {showSearch ? (
        <TitleSearch
          initialQuery={draft.title}
          onPick={(result) => {
            patch({
              tmdb: { id: result.id, mediaType: result.mediaType },
              title: draft.title || result.title,
              year: draft.year || (result.year ? String(result.year) : ""),
            });
            setShowSearch(false);
          }}
        />
      ) : null}

      <QuoteFields draft={draft} onChange={patch} idPrefix={candidate.id} />

      <label className="flex items-start gap-3 text-sm text-bone-dim">
        <input type="checkbox" className="mt-0.5 size-5 accent-amber" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        I checked the wording against the film or the official sub/dub (marks it verified)
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={approve}
          disabled={pending}
          className="min-h-12 rounded-full bg-amber px-6 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] disabled:opacity-60"
        >
          Approve
        </button>
        <button type="button" onClick={reject} disabled={pending} className="min-h-12 rounded-full border border-line px-5 hover:border-bone/40 disabled:opacity-60">
          Reject
        </button>
        {error ? <p role="alert" className="text-sm text-amber">{error}</p> : null}
      </div>
    </article>
  );
}

const PAGE = 15;

export function ReviewList({ initial }: { initial: Candidate[] }) {
  const [candidates, setCandidates] = useState(initial);
  const [shown, setShown] = useState(PAGE);
  const [log, setLog] = useState<{ approved: string[]; rejected: number }>({ approved: [], rejected: 0 });

  const finish = (id: string, result: Done) => {
    setCandidates((current) => current.filter((c) => c.id !== id));
    setLog((current) =>
      result.kind === "approved"
        ? { ...current, approved: [...current.approved, result.id] }
        : { ...current, rejected: current.rejected + 1 },
    );
  };

  return (
    <div className="grid gap-6">
      <p role="status" className="text-sm text-bone-dim">
        {candidates.length} waiting · {log.approved.length} approved · {log.rejected} rejected this visit
        {log.approved.length > 0 ? (
          <>
            {" · "}
            <Link href={`/q/${log.approved[log.approved.length - 1]}`} className="underline">
              See the last one
            </Link>
          </>
        ) : null}
      </p>
      {candidates.length === 0 ? (
        <p className="rounded-3xl border border-line p-6 text-bone-dim">
          Nothing to review. Run <code>npm run collect -- &quot;Title&quot;</code> to fetch candidates.
        </p>
      ) : null}
      {candidates.slice(0, shown).map((candidate) => (
        <ReviewCard key={candidate.id} candidate={candidate} onDone={(result) => finish(candidate.id, result)} />
      ))}
      {candidates.length > shown ? (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="min-h-12 rounded-full border border-line">
          Show {Math.min(PAGE, candidates.length - shown)} more
        </button>
      ) : null}
    </div>
  );
}

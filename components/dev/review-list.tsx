"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { approveCandidateAction, rejectCandidateAction } from "@/app/dev/actions";
import type { Candidate } from "@/lib/collector/candidate-schema";
import { darkWords, suggestMoods } from "@/lib/collector/suggest";
import { draftToInput, inputClass, labelClass, type QuoteDraft } from "./draft";
import { QuoteFields } from "./quote-fields";
import { TitleSearch } from "./title-search";

const MAX_READY_LENGTH = 500;

function toDraft(candidate: Candidate): QuoteDraft {
  return {
    text: candidate.text,
    character: candidate.character,
    title: candidate.title,
    year: candidate.year ? String(candidate.year) : "",
    type: candidate.type ?? "movie",
    tmdb: candidate.tmdb,
    anilistId: candidate.anilistId,
    moods: candidate.moods.length > 0 ? candidate.moods : suggestMoods(candidate.text),
    context: candidate.context,
    spoiler: candidate.spoiler,
    translation: candidate.translation ?? (candidate.type === "anime" ? "sub" : null),
    backdropPath: candidate.backdropPath,
  };
}

/** Why a candidate can't be approved in bulk. Empty means it's ready. */
function blockers(draft: QuoteDraft): string[] {
  const reasons: string[] = [];
  if (draft.moods.length === 0) reasons.push("no mood");
  if (!/^\d{4}$/.test(draft.year)) reasons.push("no year");
  if (!draft.character.trim()) reasons.push("no character");
  if (draft.text.trim().length > MAX_READY_LENGTH) reasons.push("long speech, trim it");
  if (darkWords(draft.text).length > 0) reasons.push("may be too dark");
  if (draft.type === "anime" && draft.translation === null) reasons.push("needs sub or dub");
  return reasons;
}

type Done = { kind: "approved"; id: string } | { kind: "rejected" };

type CardProps = {
  candidate: Candidate;
  draft: QuoteDraft;
  onChange: (patch: Partial<QuoteDraft>) => void;
  onDone: (result: Done) => void;
};

function ReviewCard({ candidate, draft, onChange, onDone }: CardProps) {
  const [checked, setChecked] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const flagged = darkWords(draft.text);
  const reasons = blockers(draft);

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
        <span className={`ml-auto rounded-full px-2 py-0.5 ${reasons.length ? "bg-bone/10" : "bg-amber/15 text-amber"}`}>
          {reasons.length ? `Needs a look: ${reasons.join(", ")}` : "Ready"}
        </span>
      </div>

      {flagged.length > 0 ? (
        <p role="note" className="rounded-xl border border-ember/50 bg-ember/10 px-3 py-2 text-sm text-bone">
          This may be too dark for someone having a hard night (it mentions: {flagged.join(", ")}). Read it before
          approving.
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className={labelClass} htmlFor={`${candidate.id}-title`}>
            Title
          </label>
          <input id={`${candidate.id}-title`} className={inputClass} value={draft.title} onChange={(e) => onChange({ title: e.target.value })} />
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
            onChange={(e) => onChange({ year: e.target.value.replace(/[^0-9]/g, "").slice(0, 4) })}
          />
        </div>
      </div>
      <div className="text-xs text-bone-faint">
        {draft.tmdb ? `TMDB ${draft.tmdb.mediaType} #${draft.tmdb.id}` : "No TMDB entry yet (the still is looked up by title)."}{" "}
        <button type="button" className="underline" onClick={() => setShowSearch((v) => !v)}>
          {showSearch ? "Hide search" : "Pick on TMDB"}
        </button>
      </div>
      {showSearch ? (
        <TitleSearch
          initialQuery={draft.title}
          onPick={(result) => {
            onChange({
              tmdb: { id: result.id, mediaType: result.mediaType },
              title: draft.title || result.title,
              year: draft.year || (result.year ? String(result.year) : ""),
            });
            setShowSearch(false);
          }}
        />
      ) : null}

      <QuoteFields draft={draft} onChange={onChange} idPrefix={candidate.id} />
      {candidate.moods.length === 0 ? (
        <p className="-mt-3 text-xs text-bone-faint">Moods were suggested from the words in the line. Change them if they don&apos;t fit.</p>
      ) : null}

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
type View = "all" | "ready" | "look";

export function ReviewList({ initial }: { initial: Candidate[] }) {
  const [candidates, setCandidates] = useState(initial);
  const [drafts, setDrafts] = useState<Record<string, QuoteDraft>>(() =>
    Object.fromEntries(initial.map((candidate) => [candidate.id, toDraft(candidate)])),
  );
  const [view, setView] = useState<View>("all");
  const [shown, setShown] = useState(PAGE);
  const [log, setLog] = useState<{ approved: string[]; rejected: number; failed: number }>({ approved: [], rejected: 0, failed: 0 });
  const [bulkBusy, startBulk] = useTransition();

  const draftFor = (candidate: Candidate) => drafts[candidate.id] ?? toDraft(candidate);
  const readyIds = useMemo(
    () => new Set(candidates.filter((c) => blockers(drafts[c.id] ?? toDraft(c)).length === 0).map((c) => c.id)),
    [candidates, drafts],
  );
  const visible = candidates.filter((c) => (view === "all" ? true : view === "ready" ? readyIds.has(c.id) : !readyIds.has(c.id)));

  const finish = (id: string, result: Done) => {
    setCandidates((current) => current.filter((c) => c.id !== id));
    setLog((current) =>
      result.kind === "approved"
        ? { ...current, approved: [...current.approved, result.id] }
        : { ...current, rejected: current.rejected + 1 },
    );
  };

  const approveReady = () => {
    const ready = candidates.filter((c) => readyIds.has(c.id));
    if (ready.length === 0) return;
    const ok = window.confirm(
      `Approve ${ready.length} quote${ready.length === 1 ? "" : "s"} with the moods shown? They go live as unverified, so you can still check the wording later.`,
    );
    if (!ok) return;
    startBulk(async () => {
      for (const candidate of ready) {
        const result = await approveCandidateAction({
          candidateId: candidate.id,
          quote: draftToInput(draftFor(candidate)),
          wordingChecked: false,
          source: candidate.source,
        });
        if (result.ok) finish(candidate.id, { kind: "approved", id: result.data.id });
        else setLog((current) => ({ ...current, failed: current.failed + 1 }));
      }
    });
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-line bg-ink-2 p-4">
        <p role="status" className="text-sm text-bone-dim">
          {candidates.length} waiting ({readyIds.size} ready) · {log.approved.length} approved · {log.rejected} rejected
          {log.failed ? ` · ${log.failed} couldn't be approved` : ""}
          {log.approved.length > 0 ? (
            <>
              {" · "}
              <Link href={`/q/${log.approved[log.approved.length - 1]}`} className="underline">
                See the last one
              </Link>
            </>
          ) : null}
        </p>
        <label className="ml-auto flex items-center gap-2 text-sm text-bone-dim">
          Show
          <select className={`${inputClass} w-auto py-1.5`} value={view} onChange={(e) => { setView(e.target.value as View); setShown(PAGE); }}>
            <option value="all">All</option>
            <option value="ready">Ready</option>
            <option value="look">Needs a look</option>
          </select>
        </label>
        <button
          type="button"
          onClick={approveReady}
          disabled={bulkBusy || readyIds.size === 0}
          className="min-h-11 rounded-full bg-amber px-5 font-bold text-ink disabled:opacity-50"
        >
          {bulkBusy ? "Approving…" : `Approve all ready (${readyIds.size})`}
        </button>
      </div>

      {candidates.length === 0 ? (
        <p className="rounded-3xl border border-line p-6 text-bone-dim">
          Nothing to review. Run <code>npm run collect -- --list</code> to fetch candidates for your title list.
        </p>
      ) : null}

      {visible.slice(0, shown).map((candidate) => (
        <ReviewCard
          key={candidate.id}
          candidate={candidate}
          draft={draftFor(candidate)}
          onChange={(patch) => setDrafts((current) => ({ ...current, [candidate.id]: { ...draftFor(candidate), ...patch } }))}
          onDone={(result) => finish(candidate.id, result)}
        />
      ))}
      {visible.length > shown ? (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="min-h-12 rounded-full border border-line">
          Show {Math.min(PAGE, visible.length - shown)} more
        </button>
      ) : null}
    </div>
  );
}

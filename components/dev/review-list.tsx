"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { approveCandidateAction, joinCandidatesAction, rejectCandidateAction } from "@/app/dev/actions";
import type { Candidate } from "@/lib/collector/candidate-schema";
import { darkWords, moodStrength, suggestMoods } from "@/lib/collector/suggest";
import { draftToInput, inputClass, labelClass, type QuoteDraft } from "./draft";
import { QuickReview } from "./quick-review";
import { QuoteFields } from "./quote-fields";
import { TitleSearch } from "./title-search";

const MAX_READY_LENGTH = 500;
/** Very short lines are usually jokes or fragments, so they're checked by hand. */
const MIN_READY_LENGTH = 40;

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
function blockers(draft: QuoteDraft, candidate: Candidate): string[] {
  const reasons: string[] = [];
  // OCR can misread a word, so text from a screenshot is always checked by eye.
  if (candidate.screenshot) reasons.push("read from a screenshot, check the text");
  if (draft.moods.length === 0) reasons.push("no mood");
  else if (candidate.moods.length === 0 && moodStrength(draft.text) < 2) reasons.push("mood is a weak guess");
  if (!/^\d{4}$/.test(draft.year)) reasons.push("no year");
  if (!draft.character.trim()) reasons.push("no character");
  if (draft.text.trim().length > MAX_READY_LENGTH) reasons.push("long speech, trim it");
  if (draft.text.trim().length < MIN_READY_LENGTH) reasons.push("very short");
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
  /** Joins this screenshot line with the next one of the same title. Returns an error message or null. */
  onJoinNext?: () => Promise<string | null>;
};

function ScreenshotStrip({ files }: { files: readonly string[] }) {
  return (
    <figure className="grid gap-2">
      <div className={`grid gap-2 ${files.length > 1 ? "sm:grid-cols-2" : "max-w-2xl"}`}>
        {files.map((file) => (
          <div key={file} className="relative aspect-video overflow-hidden rounded-xl border border-line bg-ink">
            <Image
              src={`/dev/screenshots/${encodeURIComponent(file)}`}
              alt={`Your screenshot ${file}`}
              fill
              loading="eager"
              unoptimized
              sizes="(min-width: 768px) 360px, 100vw"
              className="object-contain"
            />
          </div>
        ))}
      </div>
      <figcaption className="text-xs text-bone-faint">
        The text below was read from {files.length > 1 ? "these screenshots" : "this screenshot"} by OCR. Fix any misread words,
        then add who says it.
      </figcaption>
    </figure>
  );
}

function ReviewCard({ candidate, draft, onChange, onDone, onJoinNext }: CardProps) {
  const [checked, setChecked] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const flagged = darkWords(draft.text);
  const reasons = blockers(draft, candidate);

  const approve = () =>
    startTransition(async () => {
      const result = await approveCandidateAction({
        candidateId: candidate.id,
        quote: draftToInput(draft),
        wordingChecked: checked,
        // Your own screenshots need no credit line on the site.
        source: candidate.screenshot ? null : candidate.source,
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

      {candidate.screenshot ? <ScreenshotStrip files={[candidate.screenshot, ...(candidate.moreScreenshots ?? [])]} /> : null}
      {onJoinNext ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const problem = await onJoinNext();
              if (problem) setError(problem);
            })
          }
          className="justify-self-start rounded-full border border-line px-4 py-2 text-sm hover:border-amber/50 disabled:opacity-60"
        >
          The line continues: join with the next screenshot
        </button>
      ) : null}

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
type View = "all" | "ready" | "look" | "screens";

export function ReviewList({ initial }: { initial: Candidate[] }) {
  const [candidates, setCandidates] = useState(initial);
  const [drafts, setDrafts] = useState<Record<string, QuoteDraft>>(() =>
    Object.fromEntries(initial.map((candidate) => [candidate.id, toDraft(candidate)])),
  );
  const [view, setView] = useState<View>("all");
  const [layout, setLayout] = useState<"cards" | "list">("cards");
  const [titleFilter, setTitleFilter] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [log, setLog] = useState<{ approved: string[]; rejected: number; failed: number }>({ approved: [], rejected: 0, failed: 0 });
  const [bulkBusy, startBulk] = useTransition();

  const draftFor = (candidate: Candidate) => drafts[candidate.id] ?? toDraft(candidate);
  const readyIds = useMemo(
    () => new Set(candidates.filter((c) => blockers(drafts[c.id] ?? toDraft(c), c).length === 0).map((c) => c.id)),
    [candidates, drafts],
  );
  const visible = candidates.filter(
    (c) =>
      (!titleFilter || c.title === titleFilter) &&
      (view === "all" ? true : view === "ready" ? readyIds.has(c.id) : view === "screens" ? Boolean(c.screenshot) : !readyIds.has(c.id)),
  );
  const screenshotCount = candidates.filter((c) => c.screenshot).length;
  const titleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of candidates) counts.set(c.title, (counts.get(c.title) ?? 0) + 1);
    return [...counts].sort((a, b) => a[0].localeCompare(b[0], "en"));
  }, [candidates]);
  const step = layout === "list" ? 100 : PAGE;

  /** The next screenshot line of the same title, for joining a line split across frames. */
  const nextScreenshotOf = (candidate: Candidate): Candidate | undefined => {
    if (!candidate.screenshot) return undefined;
    const index = candidates.findIndex((c) => c.id === candidate.id);
    return candidates.slice(index + 1).find((c) => c.screenshot && c.title === candidate.title);
  };

  const join = async (first: Candidate, second: Candidate): Promise<string | null> => {
    const text = `${draftFor(first).text.trim()} ${draftFor(second).text.trim()}`.replace(/\s+/g, " ");
    const result = await joinCandidatesAction(first.id, second.id, text);
    if (!result.ok) return result.error;
    const more = [...(first.moreScreenshots ?? []), ...(second.screenshot ? [second.screenshot] : []), ...(second.moreScreenshots ?? [])];
    setCandidates((current) =>
      current.flatMap((c) => (c.id === second.id ? [] : c.id === first.id ? [{ ...c, text, moreScreenshots: more }] : [c])),
    );
    setDrafts((current) => ({ ...current, [first.id]: { ...draftFor(first), text } }));
    return null;
  };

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
          source: candidate.screenshot ? null : candidate.source,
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
        <div className="ml-auto flex rounded-full border border-line p-0.5 text-sm" role="group" aria-label="Layout">
          {(["cards", "list"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={layout === option}
              onClick={() => setLayout(option)}
              className={`rounded-full px-3 py-1 ${layout === option ? "bg-bone font-bold text-ink" : "text-bone-dim"}`}
            >
              {option === "cards" ? "Cards" : "Quick list"}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-bone-dim">
          Title
          <select
            className={`${inputClass} w-auto max-w-56 py-1.5`}
            value={titleFilter}
            onChange={(e) => {
              setTitleFilter(e.target.value);
              setShown(PAGE);
            }}
          >
            <option value="">All titles ({titleCounts.length})</option>
            {titleCounts.map(([title, count]) => (
              <option key={title} value={title}>
                {title} ({count})
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-bone-dim">
          Show
          <select className={`${inputClass} w-auto py-1.5`} value={view} onChange={(e) => { setView(e.target.value as View); setShown(PAGE); }}>
            <option value="all">All</option>
            <option value="ready">Ready</option>
            <option value="look">Needs a look</option>
            <option value="screens">From my screenshots ({screenshotCount})</option>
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

      {layout === "list" ? (
        <QuickReview
          items={visible.slice(0, Math.max(shown, step))}
          draftFor={draftFor}
          reasonsFor={(candidate) => blockers(draftFor(candidate), candidate)}
          onMoods={(candidate, moods) => setDrafts((current) => ({ ...current, [candidate.id]: { ...draftFor(candidate), moods } }))}
          onApproved={(candidateId, quoteId) => finish(candidateId, { kind: "approved", id: quoteId })}
          onRejected={(candidateId) => finish(candidateId, { kind: "rejected" })}
        />
      ) : (
        visible.slice(0, shown).map((candidate) => {
          const next = nextScreenshotOf(candidate);
          return (
            <ReviewCard
              key={candidate.id}
              candidate={candidate}
              draft={draftFor(candidate)}
              onChange={(patch) => setDrafts((current) => ({ ...current, [candidate.id]: { ...draftFor(candidate), ...patch } }))}
              onDone={(result) => finish(candidate.id, result)}
              {...(next ? { onJoinNext: () => join(candidate, next) } : {})}
            />
          );
        })
      )}
      {visible.length > Math.max(shown, step) ? (
        <button type="button" onClick={() => setShown((n) => Math.max(n, step) + step)} className="min-h-12 rounded-full border border-line">
          Show {Math.min(step, visible.length - Math.max(shown, step))} more
        </button>
      ) : null}
    </div>
  );
}

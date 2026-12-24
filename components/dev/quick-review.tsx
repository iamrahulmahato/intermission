"use client";

import { useState, useTransition } from "react";
import { approveCandidateAction, rejectCandidateAction } from "@/app/dev/actions";
import type { Candidate } from "@/lib/collector/candidate-schema";
import { MOODS, type MoodSlug } from "@/lib/moods";
import { draftToInput, type QuoteDraft } from "./draft";

type Props = {
  items: Candidate[];
  draftFor: (candidate: Candidate) => QuoteDraft;
  reasonsFor: (candidate: Candidate) => string[];
  onMoods: (candidate: Candidate, moods: MoodSlug[]) => void;
  onApproved: (candidateId: string, quoteId: string) => void;
  onRejected: (candidateId: string) => void;
};

const moodBySlug = new Map(MOODS.map((mood) => [mood.slug, mood]));

/** A dense list for going through many candidates fast: tick rows, then approve or reject them together. */
export function QuickReview({ items, draftFor, reasonsFor, onMoods, onApproved, onRejected }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const chosen = items.filter((item) => selected.has(item.id));
  const approvable = chosen.filter((item) => draftFor(item).moods.length > 0 && !item.screenshot);

  const approveSelected = () =>
    startBusy(async () => {
      let done = 0;
      let failed = 0;
      for (const candidate of approvable) {
        const result = await approveCandidateAction({
          candidateId: candidate.id,
          quote: draftToInput(draftFor(candidate)),
          wordingChecked: false,
          source: candidate.source,
        });
        if (result.ok) {
          done++;
          onApproved(candidate.id, result.data.id);
        } else {
          failed++;
        }
      }
      setSelected(new Set());
      setMessage(`Approved ${done}${failed ? `, ${failed} couldn't be approved (open them as cards to see why)` : ""}.`);
    });

  const rejectSelected = () =>
    startBusy(async () => {
      let done = 0;
      for (const candidate of chosen) {
        const result = await rejectCandidateAction(candidate.id);
        if (result.ok) {
          done++;
          onRejected(candidate.id);
        }
      }
      setSelected(new Set());
      setMessage(`Rejected ${done}.`);
    });

  return (
    <div className="grid gap-3">
      <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-ink-2/95 p-3 backdrop-blur">
        <button
          type="button"
          onClick={() => setSelected(new Set(items.map((item) => item.id)))}
          className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-bone/40"
        >
          Select all {items.length} shown
        </button>
        <button type="button" onClick={() => setSelected(new Set())} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-bone/40">
          Clear
        </button>
        <span className="text-sm text-bone-dim">{chosen.length} selected</span>
        <button
          type="button"
          disabled={busy || approvable.length === 0}
          onClick={approveSelected}
          className="ml-auto rounded-full bg-amber px-4 py-1.5 text-sm font-bold text-ink disabled:opacity-50"
        >
          Approve {approvable.length}
        </button>
        <button
          type="button"
          disabled={busy || chosen.length === 0}
          onClick={rejectSelected}
          className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-ember/60 disabled:opacity-50"
        >
          Reject {chosen.length}
        </button>
        {message ? (
          <p role="status" className="w-full text-xs text-amber">
            {message}
          </p>
        ) : null}
      </div>

      <ul className="grid gap-2">
        {items.map((candidate) => {
          const draft = draftFor(candidate);
          const reasons = reasonsFor(candidate);
          const isSelected = selected.has(candidate.id);
          const unused = MOODS.filter((mood) => !draft.moods.includes(mood.slug));
          return (
            <li
              key={candidate.id}
              className={`grid grid-cols-[auto_1fr] gap-3 rounded-2xl border p-3 ${isSelected ? "border-amber/60 bg-amber/5" : "border-line bg-ink-2"}`}
            >
              <input
                type="checkbox"
                aria-label={`Select the line from ${draft.title}`}
                checked={isSelected}
                onChange={() => toggle(candidate.id)}
                className="mt-1 size-5 accent-amber"
              />
              <div className="min-w-0">
                <p className="text-[0.95rem] leading-snug text-bone">{draft.text}</p>
                <p className="mt-1 text-xs text-bone-faint">
                  — {draft.character || "unknown speaker"} · {draft.title}
                  {draft.year ? ` (${draft.year})` : ""} · {candidate.source.name}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {draft.moods.map((slug) => {
                    const mood = moodBySlug.get(slug);
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => onMoods(candidate, draft.moods.filter((m) => m !== slug))}
                        className="rounded-full border px-2 py-0.5 text-xs"
                        style={{ borderColor: mood?.color, color: mood?.color }}
                        aria-label={`Remove mood ${mood?.label}`}
                      >
                        {mood?.label} ×
                      </button>
                    );
                  })}
                  <select
                    aria-label="Add a mood"
                    className="rounded-full border border-line bg-ink px-2 py-0.5 text-xs text-bone-dim focus-visible:outline-2 focus-visible:outline-amber"
                    value=""
                    onChange={(event) => onMoods(candidate, [...draft.moods, event.target.value as MoodSlug])}
                  >
                    <option value="">+ mood</option>
                    {unused.map((mood) => (
                      <option key={mood.slug} value={mood.slug}>
                        {mood.label}
                      </option>
                    ))}
                  </select>
                  {reasons.length > 0 ? <span className="text-xs text-bone-faint">· {reasons.join(", ")}</span> : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

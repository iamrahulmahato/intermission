"use client";

import { MOODS, type MoodSlug } from "@/lib/moods";
import { QUOTE_TYPES, TYPE_LABELS } from "@/lib/quotes/types";
import { inputClass, labelClass, type QuoteDraft } from "./draft";

type Props = {
  draft: QuoteDraft;
  onChange: (patch: Partial<QuoteDraft>) => void;
  idPrefix: string;
};

/** Type, translation, the quote itself, character, moods, context and spoiler. */
export function QuoteFields({ draft, onChange, idPrefix }: Props) {
  const toggleMood = (slug: MoodSlug) =>
    onChange({ moods: draft.moods.includes(slug) ? draft.moods.filter((m) => m !== slug) : [...draft.moods, slug] });

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className={labelClass}>Type</legend>
          <div className="flex flex-wrap gap-2">
            {QUOTE_TYPES.map((type) => (
              <label key={type} className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm text-bone-dim has-[:checked]:border-amber has-[:checked]:text-amber has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber">
                <input
                  type="radio"
                  name={`${idPrefix}-type`}
                  className="sr-only"
                  checked={draft.type === type}
                  onChange={() => onChange({ type, translation: type === "anime" && !draft.translation ? "sub" : draft.translation })}
                />
                {TYPE_LABELS[type]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={labelClass}>English wording</legend>
          <div className="flex flex-wrap gap-2">
            {([null, "sub", "dub"] as const).map((value) => (
              <label key={value ?? "none"} className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm text-bone-dim has-[:checked]:border-amber has-[:checked]:text-amber has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber">
                <input
                  type="radio"
                  name={`${idPrefix}-translation`}
                  className="sr-only"
                  checked={draft.translation === value}
                  onChange={() => onChange({ translation: value })}
                />
                {value === null ? "Original English" : value === "sub" ? "Official sub" : "Official dub"}
              </label>
            ))}
          </div>
          {draft.type === "anime" && draft.translation === null ? (
            <p className="mt-1.5 text-xs text-amber">Anime needs the sub or dub wording.</p>
          ) : null}
        </fieldset>
      </div>

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-text`}>
          Quote, word for word
        </label>
        <textarea
          id={`${idPrefix}-text`}
          className={`${inputClass} min-h-32 text-lg leading-relaxed`}
          value={draft.text}
          onChange={(event) => onChange({ text: event.target.value })}
          placeholder="Type it exactly as it appears in the subtitle or dub"
        />
        <p className="mt-1 text-right text-xs text-bone-faint">{draft.text.trim().length} characters</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-character`}>
            Character
          </label>
          <input
            id={`${idPrefix}-character`}
            className={inputClass}
            value={draft.character}
            onChange={(event) => onChange({ character: event.target.value })}
            placeholder="Who says it"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor={`${idPrefix}-context`}>
            Context (spoiler-free, optional)
          </label>
          <input
            id={`${idPrefix}-context`}
            className={inputClass}
            value={draft.context}
            maxLength={200}
            onChange={(event) => onChange({ context: event.target.value })}
            placeholder="Who they're talking to, no plot twists"
          />
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>Moods (pick at least one)</legend>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => {
            const on = draft.moods.includes(mood.slug);
            return (
              <button
                key={mood.slug}
                type="button"
                aria-pressed={on}
                onClick={() => toggleMood(mood.slug)}
                className="rounded-full border px-3 py-1.5 text-sm transition-colors"
                style={on ? { borderColor: mood.color, color: mood.color, background: `${mood.color}1a` } : undefined}
              >
                {on ? "✓ " : ""}
                {mood.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex items-center gap-3 text-sm text-bone-dim">
        <input
          type="checkbox"
          className="size-5 accent-amber"
          checked={draft.spoiler}
          onChange={(event) => onChange({ spoiler: event.target.checked })}
        />
        This line gives away a big twist (keep it blurred until tapped)
      </label>
    </div>
  );
}

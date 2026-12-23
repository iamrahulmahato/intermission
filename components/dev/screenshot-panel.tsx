"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore } from "react";
import { createStorageStore } from "@/lib/storage/store";
import { inputClass, labelClass } from "./draft";

export type ScreenshotGroup = { title: string; files: string[] };

const doneStore = createStorageStore<readonly string[]>({
  area: "local",
  key: "intermission:dev:screenshots-done:v1",
  fallback: [],
  parse: (raw) => (Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : null),
});

type Props = { groups: ScreenshotGroup[]; onUseTitle: (title: string) => void };

/** Your own screenshots, one at a time, so you can type the quote you see. */
export function ScreenshotPanel({ groups, onUseTitle }: Props) {
  const done = useSyncExternalStore(doneStore.subscribe, doneStore.getSnapshot, doneStore.getServerSnapshot);
  const doneSet = useMemo(() => new Set(done), [done]);
  const [groupIndex, setGroupIndex] = useState(0);
  const [fileIndex, setFileIndex] = useState(0);
  const [hideDone, setHideDone] = useState(true);

  const group = groups[groupIndex];
  const files = useMemo(
    () => (group ? group.files.filter((file) => !hideDone || !doneSet.has(file)) : []),
    [group, hideDone, doneSet],
  );
  const file = files[Math.min(fileIndex, Math.max(0, files.length - 1))];

  if (groups.length === 0) {
    return (
      <p className="text-sm text-bone-faint">
        No screenshots found. Put them in <code>some-personal-quote-collection/QUOTES</code> or set{" "}
        <code>SCREENSHOTS_DIR</code> in <code>.env.local</code>.
      </p>
    );
  }

  const toggleDone = () => {
    if (!file) return;
    doneStore.update((current) => (current.includes(file) ? current.filter((f) => f !== file) : [...current, file]));
  };

  const totalDone = groups.reduce((sum, g) => sum + g.files.filter((f) => doneSet.has(f)).length, 0);
  const total = groups.reduce((sum, g) => sum + g.files.length, 0);

  return (
    <div className="grid gap-3">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label className={labelClass} htmlFor="shot-group">
            Your screenshots ({totalDone} of {total} done)
          </label>
          <select
            id="shot-group"
            className={inputClass}
            value={groupIndex}
            onChange={(event) => {
              setGroupIndex(Number(event.target.value));
              setFileIndex(0);
            }}
          >
            {groups.map((g, i) => {
              const left = g.files.filter((f) => !doneSet.has(f)).length;
              return (
                <option key={g.title} value={i}>
                  {g.title} · {left} left of {g.files.length}
                </option>
              );
            })}
          </select>
        </div>
        <button
          type="button"
          onClick={() => group && onUseTitle(group.title)}
          className="shrink-0 rounded-xl border border-line px-3 py-2.5 text-sm hover:border-amber/50"
        >
          Search this title
        </button>
      </div>

      <div className="relative aspect-video overflow-hidden rounded-xl border border-line bg-ink">
        {file ? (
          <Image
            key={file}
            src={`/dev/screenshots/${encodeURIComponent(file)}`}
            alt={`Screenshot ${file}`}
            fill
            loading="eager"
            unoptimized
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain"
          />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-bone-faint">
            Everything in this group is marked done.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          disabled={fileIndex <= 0}
          onClick={() => setFileIndex((i) => Math.max(0, i - 1))}
          className="rounded-xl border border-line px-3 py-2 disabled:opacity-40"
        >
          ← Previous
        </button>
        <span className="text-bone-faint">
          {files.length ? Math.min(fileIndex, files.length - 1) + 1 : 0} / {files.length}
        </span>
        <button
          type="button"
          disabled={fileIndex >= files.length - 1}
          onClick={() => setFileIndex((i) => Math.min(files.length - 1, i + 1))}
          className="rounded-xl border border-line px-3 py-2 disabled:opacity-40"
        >
          Next →
        </button>
        <button
          type="button"
          disabled={!file}
          onClick={toggleDone}
          aria-pressed={file ? doneSet.has(file) : false}
          className="ml-auto rounded-xl border border-line px-3 py-2 hover:border-amber/50 disabled:opacity-40"
        >
          {file && doneSet.has(file) ? "Marked done ✓" : "Mark done"}
        </button>
        <label className="flex items-center gap-2 text-bone-dim">
          <input type="checkbox" className="accent-amber" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
          Hide done
        </label>
      </div>
    </div>
  );
}

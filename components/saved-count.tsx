"use client";

import { useFavorites } from "@/lib/storage/favorites";

/** A small count next to "Saved". Renders nothing until something is saved. */
export function SavedCount() {
  const { ids } = useFavorites();
  if (ids.length === 0) return null;
  return (
    <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-amber px-1.5 text-xs font-bold leading-5 text-ink">
      {ids.length}
      <span className="sr-only"> saved</span>
    </span>
  );
}

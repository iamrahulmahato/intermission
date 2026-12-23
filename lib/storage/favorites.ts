"use client";

import { useCallback, useSyncExternalStore } from "react";
import { createStorageStore } from "./store";

const EMPTY: readonly string[] = Object.freeze([]);

/** Saved quote ids, newest first. Stored only in this browser. */
const favoritesStore = createStorageStore<readonly string[]>({
  area: "local",
  key: "intermission:favorites:v1",
  fallback: EMPTY,
  parse: (raw) =>
    Array.isArray(raw)
      ? [...new Set(raw.filter((id): id is string => typeof id === "string" && id.length < 200))]
      : null,
});

export function useFavorites() {
  const ids = useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
    favoritesStore.getServerSnapshot,
  );

  const toggle = useCallback((id: string) => {
    favoritesStore.update((current) =>
      current.includes(id) ? current.filter((saved) => saved !== id) : [id, ...current],
    );
  }, []);

  const remove = useCallback((id: string) => {
    favoritesStore.update((current) => current.filter((saved) => saved !== id));
  }, []);

  return { ids, toggle, remove, has: (id: string) => ids.includes(id) };
}

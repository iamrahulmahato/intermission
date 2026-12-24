"use client";

import { useSyncExternalStore } from "react";
import { TYPE_FILTERS, initialPlayerState, type PlayerState, type TypeFilter } from "@/lib/select/player";
import { createStorageStore, type StorageStore } from "./store";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parsePlayerState(raw: unknown): PlayerState | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  if (!isStringArray(value.history) || !isStringArray(value.seen)) return null;
  if (typeof value.index !== "number" || typeof value.ended !== "boolean") return null;
  if (!TYPE_FILTERS.includes(value.filter as TypeFilter)) return null;
  const history = value.history.slice(-200);
  const dropped = value.history.length - history.length;
  return {
    history,
    index: Math.max(0, Math.min(history.length - 1, Math.trunc(value.index) - dropped)),
    seen: value.seen.slice(-500),
    ended: value.ended,
    filter: value.filter as TypeFilter,
  };
}

const stores = new Map<string, StorageStore<PlayerState>>();

function storeFor(mood: string, openingId: string | null): StorageStore<PlayerState> {
  const key = `${mood}:${openingId ?? ""}`;
  let store = stores.get(key);
  if (!store) {
    store = createStorageStore<PlayerState>({
      area: "session",
      key: `intermission:mood:${mood}:v1`,
      fallback: initialPlayerState(openingId),
      parse: parsePlayerState,
    });
    stores.set(key, store);
  }
  return store;
}

/** The server snapshot is the opening quote, so hydration matches. */
export function usePlayerState(mood: string, openingId: string | null) {
  const store = storeFor(mood, openingId);
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return [state, store.update] as const;
}

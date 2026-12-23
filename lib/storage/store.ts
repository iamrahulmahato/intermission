type Listener = () => void;

export type StorageStore<T> = {
  subscribe: (listener: Listener) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  set: (value: T) => void;
  update: (fn: (current: T) => T) => void;
};

/**
 * A tiny external store over localStorage or sessionStorage, for use with
 * useSyncExternalStore. Hydration starts from `fallback` (the server
 * snapshot), then switches to the stored value with no effect needed.
 * If storage is unavailable (private mode, quota), it keeps working in memory.
 */
export function createStorageStore<T>(options: {
  area: "local" | "session";
  key: string;
  fallback: T;
  parse: (raw: unknown) => T | null;
}): StorageStore<T> {
  const { area, key, fallback, parse } = options;
  const listeners = new Set<Listener>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T = fallback;
  let memoryOnly = false;

  function storage(): Storage | null {
    if (typeof window === "undefined") return null;
    try {
      return area === "local" ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  }

  function getSnapshot(): T {
    if (memoryOnly) return cachedValue;
    let raw: string | null = null;
    try {
      raw = storage()?.getItem(key) ?? null;
    } catch {
      return cachedValue;
    }
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    if (raw === null) {
      cachedValue = fallback;
    } else {
      try {
        cachedValue = parse(JSON.parse(raw)) ?? fallback;
      } catch {
        cachedValue = fallback;
      }
    }
    return cachedValue;
  }

  function set(value: T) {
    const raw = JSON.stringify(value);
    try {
      const target = storage();
      if (!target) throw new Error("no storage");
      target.setItem(key, raw);
      cachedRaw = raw;
    } catch {
      memoryOnly = true;
    }
    cachedValue = value;
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: Listener) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    subscribe,
    getSnapshot,
    getServerSnapshot: () => fallback,
    set,
    update: (fn) => set(fn(getSnapshot())),
  };
}

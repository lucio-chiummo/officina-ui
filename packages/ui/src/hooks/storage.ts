import { useCallback, useRef, useSyncExternalStore } from 'react';

type Entry = { raw: string | null; value: unknown; found: boolean };

const EMPTY: Entry = { raw: null, value: undefined, found: false };

function parse(raw: string | null): Entry {
  if (raw === null) return EMPTY;
  try {
    return { raw, value: JSON.parse(raw), found: true };
  } catch {
    return { raw, value: undefined, found: false };
  }
}

/**
 * A hook like `useState` that keeps its value in a browser storage. Every component that
 * uses the same key shows the same value, and other tabs follow when the storage is shared.
 */
export function createStorageHook(getStorage: () => Storage) {
  const entries = new Map<string, Entry>();
  /** Values that the storage refused: it is full, blocked, or they are no JSON. */
  const unsaved = new Map<string, Entry>();
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((listener) => listener());

  const read = (key: string): Entry => {
    const kept = unsaved.get(key);
    if (kept) return kept;
    let raw: string | null = null;
    try {
      raw = getStorage().getItem(key);
    } catch {
      return EMPTY;
    }
    const known = entries.get(key);
    if (known && known.raw === raw) return known;
    const entry = parse(raw);
    entries.set(key, entry);
    return entry;
  };

  const write = (key: string, value: unknown) => {
    unsaved.delete(key);
    try {
      const raw = JSON.stringify(value) as string | undefined;
      if (raw === undefined) {
        getStorage().removeItem(key);
      } else {
        getStorage().setItem(key, raw);
        entries.set(key, { raw, value, found: true });
      }
    } catch {
      unsaved.set(key, { raw: null, value, found: true });
    }
    notify();
  };

  const erase = (key: string) => {
    unsaved.delete(key);
    try {
      getStorage().removeItem(key);
    } catch {
      // A blocked storage holds nothing to remove.
    }
    notify();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === null) unsaved.clear();
    else unsaved.delete(event.key);
    notify();
  };

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
  };

  return function useStorage<T>(key: string, defaultValue: T) {
    // The first default of a key is kept, so that an object written inline does not change
    // the value on every render.
    const fallback = useRef({ key, value: defaultValue });
    if (fallback.current.key !== key) fallback.current = { key, value: defaultValue };

    const entry = useSyncExternalStore(
      subscribe,
      () => read(key),
      () => EMPTY,
    );

    const setValue = useCallback(
      (next: T | ((prev: T) => T)) => {
        const current = read(key);
        const previous = current.found ? (current.value as T) : fallback.current.value;
        write(key, typeof next === 'function' ? (next as (prev: T) => T)(previous) : next);
      },
      [key],
    );

    const remove = useCallback(() => erase(key), [key]);

    const value = entry.found ? (entry.value as T) : fallback.current.value;
    return [value, setValue, remove] as const;
  };
}

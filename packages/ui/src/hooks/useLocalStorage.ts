import { createStorageHook } from './storage';

const useStorage = createStorageHook(() => window.localStorage);

/**
 * State that stays after the page is closed. Components and tabs with the same key share it.
 * The server, and the first render after it, use `defaultValue`.
 */
export function useLocalStorage<T>(key: string, defaultValue: T) {
  return useStorage(key, defaultValue);
}

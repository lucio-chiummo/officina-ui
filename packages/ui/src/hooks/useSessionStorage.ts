import { createStorageHook } from './storage';

const useStorage = createStorageHook(() => window.sessionStorage);

/**
 * State that stays until the tab is closed. Components with the same key share it.
 * The server, and the first render after it, use `defaultValue`.
 */
export function useSessionStorage<T>(key: string, defaultValue: T) {
  return useStorage(key, defaultValue);
}

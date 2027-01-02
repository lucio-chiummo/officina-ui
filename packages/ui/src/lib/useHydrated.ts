import { useSyncExternalStore } from 'react';

const noChange = () => () => undefined;

/**
 * False on the server and while React takes over its HTML, then true. For text that differs
 * between the two, such as a local time: the server is in another time zone than the reader.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noChange,
    () => true,
    () => false,
  );
}

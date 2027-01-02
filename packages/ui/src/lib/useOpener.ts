import { useRef, type RefObject } from 'react';

/**
 * The element that had focus before a dialog opened, to give it back. Read while rendering: an
 * effect comes after the `autoFocus` of a field in the dialog, and would find that field.
 */
export function useOpener(open: boolean): RefObject<HTMLElement | null> {
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== 'undefined') {
    const { activeElement } = document;
    opener.current = activeElement instanceof HTMLElement ? activeElement : null;
  }
  wasOpen.current = open;
  return opener;
}

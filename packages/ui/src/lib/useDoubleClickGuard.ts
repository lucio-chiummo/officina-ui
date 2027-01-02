import { useCallback, useRef, type MouseEvent } from 'react';

/** The longest time between two clicks that systems count as a double click by default. */
const DOUBLE_CLICK_MS = 500;

/**
 * Says whether a click is the second one of a double click. A menu or dialog that closes on the
 * first one stays under the pointer while it fades out, and would run its action again.
 */
export function useDoubleClickGuard() {
  const last = useRef<{ target: Element; time: number } | null>(null);
  const isSecondClick = useCallback((event: MouseEvent) => {
    const { currentTarget: target, timeStamp: time } = event;
    const isSecond = last.current?.target === target && time - last.current.time < DOUBLE_CLICK_MS;
    last.current = { target, time };
    return isSecond;
  }, []);
  /** For when it opens again, which can be before it has faded out. */
  const reset = useCallback(() => {
    last.current = null;
  }, []);
  return { isSecondClick, reset };
}

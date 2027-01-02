import { type RefObject, useEffect } from 'react';

/** How long after a touch a browser can still send the mouse events it makes from it. */
const TOUCH_ECHO_MS = 1000;

type Handler = (event: MouseEvent | TouchEvent) => void;

export function useClickOutside<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  handler: Handler,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;
    let lastTouch = -Infinity;
    const listener = (e: MouseEvent | TouchEvent) => {
      // A tap sends both events, and a handler that toggles must run once.
      if (e.type === 'touchstart') lastTouch = e.timeStamp;
      else if (e.timeStamp - lastTouch < TOUCH_ECHO_MS) return;
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      handler(e);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler, enabled]);
}

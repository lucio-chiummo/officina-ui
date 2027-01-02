import { type RefObject, useEffect, useRef } from 'react';

/** How long after a touch a browser can still send the mouse events it makes from it. */
const TOUCH_ECHO_MS = 1000;

type Handler = (event: MouseEvent | TouchEvent) => void;

export function useClickOutside<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  handler: Handler,
  enabled = true,
) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;
  // Outlives the effect: the handler often renders again between the two events of a tap.
  const lastTouch = useRef(-Infinity);

  useEffect(() => {
    if (!enabled) return;
    const listener = (e: MouseEvent | TouchEvent) => {
      // A tap sends both events, and a handler that toggles must run once.
      if (e.type === 'touchstart') lastTouch.current = e.timeStamp;
      else if (e.timeStamp - lastTouch.current < TOUCH_ECHO_MS) return;
      // The path, not the target: a shadow root hides that, and a press can have removed it.
      if (!ref.current || e.composedPath().includes(ref.current)) return;
      handlerRef.current(e);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, enabled]);
}

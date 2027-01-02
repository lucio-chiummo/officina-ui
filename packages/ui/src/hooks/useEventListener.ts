import { type RefObject, useEffect, useRef } from 'react';

import { useElementEffect } from './useElementEffect';

export function useEventListener<K extends keyof WindowEventMap>(
  event: K,
  handler: (e: WindowEventMap[K]) => void,
  target?: RefObject<HTMLElement> | null,
  options?: AddEventListenerOptions,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  // `options` is nearly always an inline object literal, so memoising it against
  // itself stabilised nothing: the subscription was torn down and rebuilt on
  // every render. Only the three flags change behaviour, so depend on those.
  const { capture, once, passive } = options ?? {};
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const listen = (el: Window | HTMLElement) => {
    const listenerOptions = optionsRef.current;
    const listener = (e: Event) => handlerRef.current(e as WindowEventMap[K]);
    el.addEventListener(event, listener, listenerOptions);
    return () => el.removeEventListener(event, listener, listenerOptions);
  };
  const isOnWindow = !target;

  useEffect(() => {
    if (isOnWindow) return listen(window);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `listen` is new on every render
  }, [event, isOnWindow, capture, once, passive]);
  useElementEffect(target, listen, [event, capture, once, passive]);
}

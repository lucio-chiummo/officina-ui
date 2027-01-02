import { type RefObject, useRef, useState } from 'react';

import { useElementEffect } from './useElementEffect';

export function useIntersection<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  options?: IntersectionObserverInit,
): IntersectionObserverEntry | null {
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);

  // Same trap as useEventListener: an inline options object made the memo a
  // no-op, so the observer was disconnected and rebuilt every render — and each
  // rebuild re-reports the target, firing consumers repeatedly.
  const { root, rootMargin } = options ?? {};
  const thresholdKey = JSON.stringify(options?.threshold ?? null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useElementEffect(
    ref,
    (el) => {
      const observer = new IntersectionObserver((entries) => {
        // A fast scroll reports several changes at once: the last one is how things are now.
        const latest = entries[entries.length - 1];
        if (latest) setEntry(latest);
      }, optionsRef.current);
      observer.observe(el);
      return () => observer.disconnect();
    },
    [root, rootMargin, thresholdKey],
  );

  return entry;
}

import { type RefObject, useEffect, useRef } from 'react';

type Attached = { element: HTMLElement | null; deps: readonly unknown[]; detach?: () => void };

/**
 * An effect for the element of a ref. Runs again when `deps` change, and when the ref holds another
 * element: one that mounts after the component, goes away or is replaced tells nobody. It needs no
 * state, so a ref that is new on every render cannot make it render forever.
 */
export function useElementEffect<T extends HTMLElement>(
  ref: RefObject<T | null> | null | undefined,
  attach: (element: T) => () => void,
  deps: readonly unknown[] = [],
) {
  const attached = useRef<Attached | null>(null);

  // After every render, on purpose: only then can the ref hold something else.
  useEffect(() => {
    const element = ref?.current ?? null;
    const last = attached.current;
    if (last?.element === element && last.deps.every((one, i) => Object.is(one, deps[i]))) return;
    last?.detach?.();
    attached.current = { element, deps, ...(element && { detach: attach(element) }) };
  });

  useEffect(
    () => () => {
      attached.current?.detach?.();
      attached.current = null;
    },
    [],
  );
}

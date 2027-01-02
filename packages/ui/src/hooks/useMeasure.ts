import { useRef, useState } from 'react';

import { useElementEffect } from './useElementEffect';

interface Rect {
  width: number;
  height: number;
  top: number;
  left: number;
  bottom: number;
  right: number;
  x: number;
  y: number;
}

const defaultRect: Rect = { width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0, x: 0, y: 0 };

/** A plain object: the fields of a DOMRect get lost when it is copied with `...`. */
function rectOf(element: Element): Rect {
  const { width, height, top, left, bottom, right, x, y } = element.getBoundingClientRect();
  return { width, height, top, left, bottom, right, x, y };
}

export function useMeasure<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null);
  const [rect, setRect] = useState<Rect>(defaultRect);

  useElementEffect(ref, (el) => {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setRect(rectOf(entry.target));
    });
    observer.observe(el);
    setRect(rectOf(el));
    return () => observer.disconnect();
  });

  return [ref, rect] as const;
}

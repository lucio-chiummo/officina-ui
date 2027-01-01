import { useLayoutEffect, useState, type RefObject } from 'react';

// React warns about layout effects on the server, where there is no direction to read.
const useClientLayoutEffect = typeof window === 'undefined' ? () => {} : useLayoutEffect;

/**
 * The text direction at an element. It looks for a `dir` attribute first, which
 * also works where styles are not computed, as in jsdom.
 */
export function directionOf(element: Element): 'ltr' | 'rtl' {
  const dir = element.closest('[dir="ltr" i], [dir="rtl" i]')?.getAttribute('dir');
  return (dir ?? getComputedStyle(element).direction).toLowerCase() === 'rtl' ? 'rtl' : 'ltr';
}

/**
 * The text direction at an element, for parts that CSS cannot mirror: positions
 * set in JavaScript, and libraries that must be told. It is `ltr` on the server
 * and until the element is mounted, then follows the page on every render.
 */
export function useDirection(ref: RefObject<HTMLElement | null>): 'ltr' | 'rtl' {
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  useClientLayoutEffect(() => {
    if (!ref.current) return;
    setDirection(directionOf(ref.current));
  });
  return direction;
}

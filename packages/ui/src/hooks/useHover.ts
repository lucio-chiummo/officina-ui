import { type RefObject, useRef, useState } from 'react';

import { useElementEffect } from './useElementEffect';

export function useHover<T extends HTMLElement = HTMLElement>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [hovered, setHovered] = useState(false);

  useElementEffect(ref, (el) => {
    const enter = () => setHovered(true);
    const leave = () => setHovered(false);
    el.addEventListener('mouseenter', enter);
    el.addEventListener('mouseleave', leave);
    return () => {
      // An element that goes away sends no event.
      setHovered(false);
      el.removeEventListener('mouseenter', enter);
      el.removeEventListener('mouseleave', leave);
    };
  });

  return [ref, hovered];
}

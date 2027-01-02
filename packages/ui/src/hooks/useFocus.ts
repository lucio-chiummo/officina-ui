import { type RefObject, useRef, useState } from 'react';

import { useElementEffect } from './useElementEffect';

export function useFocus<T extends HTMLElement = HTMLElement>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [focused, setFocused] = useState(false);

  useElementEffect(ref, (el) => {
    const onFocus = () => setFocused(true);
    const onBlur = () => setFocused(false);
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);
    return () => {
      // An element that goes away sends no event.
      setFocused(false);
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
    };
  });

  return [ref, focused];
}

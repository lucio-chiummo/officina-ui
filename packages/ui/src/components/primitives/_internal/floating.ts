import type { ReactElement, Ref } from 'react';

import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating as useFloatingBase,
  type Placement,
  type UseFloatingReturn,
} from '@floating-ui/react';
import { version } from 'react';

export type FloatingSide = 'top' | 'right' | 'bottom' | 'left';
export type FloatingAlign = 'start' | 'center' | 'end';

export function toPlacement(side: FloatingSide = 'bottom', align: FloatingAlign = 'center') {
  return `${side}${align === 'center' ? '' : `-${align}`}` as Placement;
}

/** The ref given to an element: a prop since React 19, a field on the element before. */
export function getElementRef<T>(element: ReactElement): Ref<T> | undefined {
  const source = Number.parseInt(version, 10) >= 19 ? element.props : element;
  return (source as { ref?: Ref<T> }).ref;
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
    return;
  }
  ref.current = value;
}

export function composeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T | null) => {
    refs.forEach((ref) => assignRef(ref, node));
  };
}

/**
 * Where to put a popup of this element: in the `Modal` around it, or else at the end of the page.
 * Outside the modal, its focus trap would skip the popup, and `aria-modal` would hide it.
 */
export function portalRoot(element: Element | null): { root?: HTMLElement } {
  const dialog = element?.closest<HTMLElement>('[role="dialog"]');
  return dialog?.hasAttribute('data-officina-modal') ? { root: dialog } : {};
}

/** Scrolls a panel that is taller than the room in the window, such as a calendar when zoomed in. */
export const fitWindow = size({
  padding: 8,
  apply({ availableHeight, elements: { floating } }) {
    const border = floating.offsetHeight - floating.clientHeight;
    const isTooTall = floating.scrollHeight + border > availableHeight;
    // What the classes say, without our own limit. Measure nothing between here and setting the
    // limit again: a layout without it would scroll the panel back to the top.
    floating.style.maxHeight = '';
    const own = Number.parseFloat(getComputedStyle(floating).maxHeight);
    floating.style.overflowY = isTooTall ? 'auto' : '';
    if (isTooTall && !(own < availableHeight)) {
      floating.style.maxHeight = `${String(Math.floor(availableHeight))}px`;
    }
  },
});

export function useOfficinaFloating({
  side = 'bottom',
  align = 'center',
  sideOffset = 8,
}: {
  side?: FloatingSide;
  align?: FloatingAlign;
  sideOffset?: number;
}): UseFloatingReturn {
  return useFloatingBase({
    whileElementsMounted: autoUpdate,
    placement: toPlacement(side, align),
    middleware: [offset(sideOffset), flip(), shift({ padding: 8 })],
  });
}

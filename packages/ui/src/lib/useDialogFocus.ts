import { useEffect, useRef } from 'react';

import { useOpener } from './useOpener';

const FOCUSABLE =
  'a[href], area[href], button, input, select, textarea, iframe, summary, [tabindex], [contenteditable="true"]';

function focusables(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.hasAttribute('disabled') &&
      !el.closest('[inert], [aria-hidden="true"], [hidden]') &&
      // Skips what the browser would skip, where it can say (Safari before 17.4 cannot).
      (typeof el.checkVisibility !== 'function' || el.checkVisibility()),
  );
}

const isRadio = (el: Element | null | undefined): el is HTMLInputElement =>
  el instanceof HTMLInputElement && el.type === 'radio';

/** Whether Tab treats two elements as one: it stops once at a group of radio buttons. */
function isSameStop(a: Element | null, b: Element): boolean {
  if (a === b) return true;
  return isRadio(a) && isRadio(b) && a.name !== '' && a.name === b.name && a.form === b.form;
}

/** Focuses an element, or the chosen one of its radio buttons, as Tab does. */
function focusStop(list: HTMLElement[], stop: HTMLElement) {
  (list.find((el) => isSameStop(el, stop) && isRadio(el) && el.checked) ?? stop).focus();
}

/** The open dialogs, the last one on top. Only that one keeps the focus. */
const openDialogs: HTMLElement[] = [];

/**
 * Focus for a modal dialog (WCAG 2.4.3, WAI-ARIA dialog pattern): moves focus
 * into it when it opens, unless a field in it has `autoFocus`, keeps Tab and
 * Shift+Tab inside it, and gives focus back
 * to where it was when it closes. The container needs `tabIndex={-1}`, for
 * dialogs with nothing focusable inside.
 *
 * It takes the element rather than a ref: a dialog in a portal mounts after
 * its parent's effects run, and the element changing is what re-runs this one.
 */
export function useDialogFocus(container: HTMLElement | null, open: boolean): void {
  const opener = useOpener(open);
  const autoFocused = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open || !container) return undefined;
    const previous = opener.current;
    openDialogs.push(container);
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && container.contains(focused))
      autoFocused.current = focused;
    if (autoFocused.current && container.contains(autoFocused.current)) {
      // Strict mode runs this twice, and the focus has left the field in between.
      autoFocused.current.focus();
    } else {
      const initial = focusables(container);
      focusStop(initial, initial[0] ?? container);
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || openDialogs.at(-1) !== container) return;
      // A dialog from a library, opened from this one, keeps the focus itself.
      const modal = document.activeElement?.closest<HTMLElement>('[aria-modal="true"]');
      if (modal && !openDialogs.includes(modal)) return;
      const list = focusables(container);
      const first = list[0];
      const last = list.at(-1);
      const active = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
        container.focus();
      } else if (event.shiftKey && (isSameStop(active, first) || !container.contains(active))) {
        event.preventDefault();
        focusStop(list, last);
      } else if (!event.shiftKey && (isSameStop(active, last) || !container.contains(active))) {
        event.preventDefault();
        focusStop(list, first);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openDialogs.splice(openDialogs.indexOf(container), 1);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, container, opener]);
}

import { useEffect } from 'react';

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

/**
 * Focus for a modal dialog (WCAG 2.4.3, WAI-ARIA dialog pattern): moves focus
 * into it when it opens, keeps Tab and Shift+Tab inside it, and gives focus back
 * to where it was when it closes. The container needs `tabIndex={-1}`, for
 * dialogs with nothing focusable inside.
 *
 * It takes the element rather than a ref: a dialog in a portal mounts after
 * its parent's effects run, and the element changing is what re-runs this one.
 */
export function useDialogFocus(container: HTMLElement | null, open: boolean): void {
  useEffect(() => {
    if (!open || !container) return undefined;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (focusables(container)[0] ?? container).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const list = focusables(container);
      const first = list[0];
      const last = list.at(-1);
      const active = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
        container.focus();
      } else if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, container]);
}

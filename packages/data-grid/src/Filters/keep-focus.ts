const controls = (parent: Element, selector: string) => [
  ...parent.querySelectorAll<HTMLElement>(selector),
];

const BUTTONS = 'button:not([disabled], [tabindex="-1"])';

/**
 * Call it before removing the focused control, such as the button of a filter. If that drops the
 * focus, the closest one like it gets it, or else the closest button: the next, or the previous.
 */
export function keepFocus(alike = BUTTONS): void {
  const element = document.activeElement;
  if (!element || element === document.body) return;
  const places: { before: HTMLElement[]; after: HTMLElement[] }[] = [];
  for (const selector of new Set([alike, BUTTONS])) {
    for (let at = element.parentElement; at && at !== document.body; at = at.parentElement) {
      const all = controls(at, selector).filter((other) => other !== element);
      const isAfter = (other: HTMLElement) =>
        Boolean(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
      places.push({
        before: all.filter((other) => !isAfter(other)).reverse(),
        after: all.filter(isAfter),
      });
    }
  }
  requestAnimationFrame(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    for (const { before, after } of places) {
      const next = [...after, ...before].find((other) => other.isConnected);
      if (next) {
        next.focus();
        return;
      }
    }
  });
}

import type { KeyboardEvent } from 'react';

import { directionOf } from './useDirection';

const hasModifier = (event: KeyboardEvent) => event.altKey || event.ctrlKey || event.metaKey;

/** Events from `mirrorArrowKeys`, which must not be mirrored again. */
const mirrored = new WeakSet<Event>();

/**
 * For `onKeyDownCapture` around a widget from a library that ignores the reading direction:
 * in right-to-left text, the widget gets the other one of the left and right arrow keys.
 */
export function mirrorArrowKeys(event: KeyboardEvent<HTMLElement>) {
  const { nativeEvent } = event;
  const key = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }[event.key];
  if (!key || hasModifier(event) || mirrored.has(nativeEvent)) return;
  if (directionOf(event.currentTarget) !== 'rtl') return;
  event.stopPropagation();
  const other = new globalThis.KeyboardEvent('keydown', {
    key,
    code: key,
    shiftKey: event.shiftKey,
    repeat: event.repeat,
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  mirrored.add(other);
  if (!event.target.dispatchEvent(other)) event.preventDefault();
}

/** The arrow keys that move forward and back along the line, in the reading direction. */
export function inlineKeys(element: Element) {
  return directionOf(element) === 'rtl'
    ? ({ forward: 'ArrowLeft', back: 'ArrowRight' } as const)
    : ({ forward: 'ArrowRight', back: 'ArrowLeft' } as const);
}

/**
 * Moves focus between the elements that match `selector`, for the keys of a composite
 * widget, and returns the element that got it. The ends are joined.
 */
function moveFocus(
  event: KeyboardEvent<HTMLElement>,
  selector: string,
  { forward, back }: { forward: string[]; back: string[] },
): HTMLElement | undefined {
  if (event.defaultPrevented || hasModifier(event)) return undefined;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const index = items.findIndex((item) => item === event.target);
  let next: HTMLElement | undefined;
  if (forward.includes(event.key)) next = items[(index + 1) % items.length];
  else if (back.includes(event.key)) next = items.at(index <= 0 ? -1 : index - 1);
  if (!next) return undefined;
  event.preventDefault();
  next.focus();
  return next;
}

/** `onKeyDown` of a radio group made of buttons: as in a native one, the arrow keys move and select. */
export function onRadioGroupKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (!(event.target as Element).matches('[role="radio"]')) return;
  const { forward, back } = inlineKeys(event.currentTarget);
  moveFocus(event, '[role="radio"]:enabled', {
    forward: ['ArrowDown', forward],
    back: ['ArrowUp', back],
  })?.click();
}

/**
 * `onKeyDown` of a toolbar: the arrow keys move between its buttons and links. Fields keep
 * their own arrow keys, and so do widgets in the toolbar that handle them.
 */
export function onToolbarKeyDown(event: KeyboardEvent<HTMLElement>) {
  if (!(event.target as Element).matches('button, a')) return;
  const { forward, back } = inlineKeys(event.currentTarget);
  moveFocus(event, 'button:enabled, a[href]', { forward: [forward], back: [back] });
}

/** Moves focus to the next element whose text starts with the typed letter. */
export function focusByLetter(event: KeyboardEvent<HTMLElement>, selector: string) {
  if (event.key.length !== 1 || event.key === ' ' || hasModifier(event)) return;
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
  const from = items.findIndex((item) => item === event.target) + 1;
  const letter = event.key.toLocaleLowerCase();
  const next = [...items.slice(from), ...items.slice(0, from)].find((item) =>
    item.textContent?.trim().toLocaleLowerCase().startsWith(letter),
  );
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** `onKeyDown` of a menu made of buttons. Opening, closing and Escape are up to the menu. */
export function onMenuKeyDown(event: KeyboardEvent<HTMLElement>) {
  const selector = '[role="menuitem"]:enabled';
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)];
    items.at(event.key === 'Home' ? 0 : -1)?.focus();
    return;
  }
  if (!moveFocus(event, selector, { forward: ['ArrowDown'], back: ['ArrowUp'] })) {
    focusByLetter(event, selector);
  }
}

/**
 * Whether the key belongs to an input method, such as the Enter that accepts a Japanese word.
 * Safari ends the composition before that key, and marks it with the key code 229 only.
 */
export function isComposing({ nativeEvent }: KeyboardEvent) {
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}

/**
 * Keeps a key for the element that handled it, so that Escape closes a list and not also the
 * dialog around it. Dialogs listen on the document, where React may listen too.
 */
export function keepKey(event: KeyboardEvent<HTMLElement>) {
  event.stopPropagation();
  event.nativeEvent.stopImmediatePropagation();
}

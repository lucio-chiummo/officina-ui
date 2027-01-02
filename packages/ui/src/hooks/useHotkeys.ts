import { useEffect } from 'react';

type Modifier = 'ctrl' | 'meta' | 'alt' | 'shift';

interface HotkeyOptions {
  /** Fire on keydown (default) or keyup */
  event?: 'keydown' | 'keyup';
  /** Element to attach listener to. Defaults to window. */
  target?: HTMLElement | null;
  /** Skip while the person types in a field or an editor. Defaults to true. */
  ignoreInputs?: boolean;
}

const KEY_NAMES: Record<string, string> = { space: ' ', esc: 'escape', plus: '+' };

function parseKey(combo: string): { modifiers: Modifier[]; key: string } {
  const parts = combo.toLowerCase().split('+');
  const key = parts.pop()!;
  return { modifiers: parts as Modifier[], key: KEY_NAMES[key] ?? key };
}

function matchesCombo(e: KeyboardEvent, modifiers: Modifier[], key: string): boolean {
  const pressed = {
    ctrl: e.ctrlKey,
    meta: e.metaKey,
    alt: e.altKey,
    shift: e.shiftKey,
  };
  // Signs such as "?" need Shift on some keyboards and not on others.
  const isSign = key.length === 1 && !/[\p{L}\p{N}\s]/u.test(key);
  return (
    e.key.toLowerCase() === key &&
    modifiers.every((m) => pressed[m]) &&
    (['ctrl', 'meta', 'alt', 'shift'] as Modifier[])
      .filter((m) => !modifiers.includes(m) && !(isSign && m === 'shift'))
      .every((m) => !pressed[m])
  );
}

export function useHotkeys(
  combos: string | string[],
  handler: (e: KeyboardEvent) => void,
  options: HotkeyOptions = {},
) {
  const { event = 'keydown', target = null, ignoreInputs = true } = options;

  useEffect(() => {
    const keys = (Array.isArray(combos) ? combos : [combos]).map(parseKey);
    const el: EventTarget = target ?? window;

    const listener = (e: Event) => {
      const ke = e as KeyboardEvent;
      // Autofill sends key events without a key. Enter and Escape during a composition belong to
      // the input method.
      if (typeof ke.key !== 'string' || ke.isComposing) return;
      if (ignoreInputs) {
        // The composed path also sees fields inside a shadow root.
        const origin = ke.composedPath()[0];
        const fields = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
        if (origin instanceof Element && origin.closest(fields)) return;
      }
      if (keys.some(({ modifiers, key }) => matchesCombo(ke, modifiers, key))) {
        handler(ke);
      }
    };

    el.addEventListener(event, listener);
    return () => el.removeEventListener(event, listener);
  }, [combos, handler, event, target, ignoreInputs]);
}

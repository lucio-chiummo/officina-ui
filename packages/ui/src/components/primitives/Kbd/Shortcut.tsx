import { cn } from '@lib/utils/cn';
import { useSyncExternalStore } from 'react';

import { Kbd } from './Kbd';

export type ShortcutProps = {
  /** Combo like `"mod+k"`, `"shift+enter"`, or an array of keys. */
  keys: string | string[];
  /** Render `+` separators between keys. */
  withPlus?: boolean;
  className?: string;
};

function isApple(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);
}

/** The last plus sign of "mod++" is the plus key. */
function splitKeys(keys: string): string[] {
  if (keys === '+') return ['+'];
  return keys.endsWith('++') ? [...keys.slice(0, -2).split('+'), '+'] : keys.split('+');
}

const noChange = () => () => {};

const APPLE: Record<string, string> = {
  mod: '⌘',
  cmd: '⌘',
  meta: '⌘',
  ctrl: '⌃',
  control: '⌃',
  alt: '⌥',
  option: '⌥',
  shift: '⇧',
  enter: '↵',
  return: '↵',
  backspace: '⌫',
  delete: '⌦',
  escape: 'esc',
  esc: 'esc',
  tab: '⇥',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

const OTHER: Record<string, string> = {
  mod: 'Ctrl',
  cmd: 'Win',
  meta: 'Win',
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: 'Alt',
  option: 'Alt',
  shift: 'Shift',
  enter: 'Enter',
  return: 'Enter',
  backspace: 'Backspace',
  delete: 'Del',
  escape: 'Esc',
  esc: 'Esc',
  tab: 'Tab',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

function format(token: string, apple: boolean): string {
  const key = token.trim().toLowerCase();
  const map = apple ? APPLE : OTHER;
  if (map[key]) return map[key];
  return key.length === 1 ? key.toUpperCase() : token.trim();
}

/**
 * Platform-aware keyboard shortcut display built on {@link Kbd}. Renders
 * `"mod+k"` as ⌘K on Apple platforms and Ctrl+K elsewhere.
 */
export function Shortcut({ keys, withPlus = false, className }: ShortcutProps) {
  // The server cannot know the platform: both start with Ctrl, and Apple's keys follow at once.
  const apple = useSyncExternalStore(noChange, isApple, () => false);
  const tokens = Array.isArray(keys) ? keys : splitKeys(keys);
  const label = tokens.map((token) => format(token, apple)).join(apple ? '' : '+');

  return (
    <span
      className={cn('oui:inline-flex oui:items-center oui:gap-0.5', className)}
      // Without a role, a span cannot have a name.
      role="img"
      aria-label={label}
    >
      {tokens.map((token, index) => (
        <span
          // eslint-disable-next-line react/no-array-index-key -- key combos are short and positional
          key={`${token}-${index}`}
          className="oui:inline-flex oui:items-center oui:gap-0.5"
        >
          {withPlus && index > 0 ? (
            <span
              aria-hidden="true"
              className="oui:text-[0.625rem] oui:text-[var(--color-fg-subtle)]"
            >
              +
            </span>
          ) : null}
          <Kbd>{format(token, apple)}</Kbd>
        </span>
      ))}
    </span>
  );
}

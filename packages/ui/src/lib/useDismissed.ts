import { isValidElement, useState, type ReactNode } from 'react';

/** The text in a message, without its numbers. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string') return node.replace(/\p{N}+/gu, '');
  if (Array.isArray(node)) return node.map(textOf).join('');
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : '';
}

/**
 * Whether people closed this message. Another message shows again: they have not read it yet.
 * Numbers do not count, or a countdown would come back every second.
 */
export function useDismissed(...message: ReactNode[]): [boolean, () => void] {
  const text = message.map(textOf).join('\n');
  const [dismissedText, setDismissedText] = useState<string>();
  // Forgets it, so that the same message shows again when it comes back later.
  if (dismissedText !== undefined && dismissedText !== text) setDismissedText(undefined);
  return [dismissedText === text, () => setDismissedText(text)];
}

import { createElement, forwardRef, type ComponentPropsWithoutRef } from 'react';

type Own = {
  /** Used instead of the label that Headless UI finds. */
  labelledBy?: string | undefined;
  /** Added to the descriptions that Headless UI finds. */
  describedBy?: string | undefined;
};

/**
 * An element for the `as` property of a Headless UI control. Headless UI replaces
 * `aria-labelledby` and `aria-describedby` with its own, even when it has none,
 * so a given `aria-label` would lose against them.
 */
function withAria<T extends 'button' | 'div' | 'span'>(tag: T) {
  return forwardRef<HTMLElement, ComponentPropsWithoutRef<T> & Own>(function Aria(
    { labelledBy, describedBy, ...props },
    ref,
  ) {
    const description = [props['aria-describedby'], describedBy].filter(Boolean).join(' ');
    return createElement(tag, {
      ...props,
      ref,
      'aria-labelledby': labelledBy ?? (props['aria-label'] ? undefined : props['aria-labelledby']),
      'aria-describedby': description || undefined,
    });
  });
}

export const AriaButton = withAria('button');
export const AriaDiv = withAria('div');
export const AriaSpan = withAria('span');

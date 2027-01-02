/**
 * A ref for a group, such as a radio group, that takes no focus itself. Form libraries call
 * `focus()` on what a ref gives them, to show an error, and `Field` does for a click on its label.
 * With this, the focus goes to the item that the Tab key reaches.
 */
export function passFocusOn(group: HTMLElement | null) {
  if (!group) return;
  const focus = (options?: FocusOptions) =>
    [...group.querySelectorAll<HTMLElement>('button:enabled, [tabindex="0"]')]
      .find((item) => item.tabIndex >= 0 && item.getAttribute('aria-disabled') !== 'true')
      ?.focus(options);
  // Not an assignment: testing libraries make the method of the browser read-only.
  Object.defineProperty(group, 'focus', { configurable: true, writable: true, value: focus });
}

import { useEffect, useId, useRef, useState } from 'react';

/** Options of some components cannot be disabled, and have no such property. */
const isDisabled = (option: object) => 'disabled' in option && option.disabled === true;

/**
 * The option that the arrow keys point at, in a list next to a text field. Focus stays in the
 * field, and `aria-activedescendant` tells screen readers which option is active.
 */
export function useActiveOption(options: readonly object[], isOpen: boolean, id?: string) {
  const generatedId = useId();
  const base = id ?? generatedId;
  const [index, setIndex] = useState(-1);
  const byKeyboard = useRef(false);
  const optionId = (at: number) => `${base}-option-${String(at)}`;
  const activeId = isOpen && options[index] ? optionId(index) : undefined;

  useEffect(() => {
    // Not for the mouse: the list would move under it.
    if (!activeId || !byKeyboard.current) return;
    byKeyboard.current = false;
    const element: Partial<Element> | null = document.getElementById(activeId);
    element?.scrollIntoView?.({ block: 'nearest' });
  }, [activeId]);

  return {
    index,
    setIndex,
    /** The active option, unless it is disabled. */
    isUsable: isOpen && options[index] !== undefined && !isDisabled(options[index]),
    /** To the next option that is not disabled, if there is one. */
    move: (step: 1 | -1) => {
      byKeyboard.current = true;
      setIndex((current) => {
        const direction = current < 0 ? 1 : step;
        let at = Math.min(current, options.length) + direction;
        for (let option = options[at]; option; option = options[at]) {
          if (!isDisabled(option)) return at;
          at += direction;
        }
        return current;
      });
    },
    optionId,
    listId: `${base}-listbox`,
    /** `aria-controls` of the field: the list, while it shows. */
    controls: isOpen && options.length > 0 ? `${base}-listbox` : undefined,
    /** `aria-activedescendant` of the field. */
    activeId,
  };
}

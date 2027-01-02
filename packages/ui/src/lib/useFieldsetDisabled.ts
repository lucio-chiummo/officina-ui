import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

// React warns about layout effects on the server, where there is no fieldset to read.
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function fieldsetsAround(element: Element | null) {
  const found: HTMLFieldSetElement[] = [];
  let next = element?.closest('fieldset');
  while (next) {
    found.push(next);
    next = next.parentElement?.closest('fieldset');
  }
  return found;
}

/**
 * Whether a `<fieldset disabled>` is around the element. The browser disables native fields in it,
 * and not the sliders, checkboxes and drop zones that are made of other elements.
 */
export function useFieldsetDisabled(ref: RefObject<Element | null>): boolean {
  const [isDisabled, setIsDisabled] = useState(false);
  useClientLayoutEffect(() => {
    const element = ref.current;
    const fieldsets = fieldsetsAround(element);
    const read = () =>
      setIsDisabled(
        fieldsets.some(
          (fieldset) =>
            fieldset.disabled &&
            // As for native fields, what is in the legend stays enabled.
            !fieldset.querySelector(':scope > legend')?.contains(element),
        ),
      );
    read();
    if (fieldsets.length === 0) return;
    const observer = new MutationObserver(read);
    for (const fieldset of fieldsets) {
      observer.observe(fieldset, { attributes: true, attributeFilter: ['disabled'] });
    }
    return () => observer.disconnect();
  }, [ref]);
  return isDisabled;
}

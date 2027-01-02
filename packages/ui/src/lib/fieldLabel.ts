import { createContext, useContext } from 'react';

/** The control of a `Field` or `FormControl`, and the label beside it. */
export const FieldLabelContext = createContext<{ id: string; labelId: string } | null>(null);

/**
 * The id of the label for a control that is no native field: `<label for>` does not name those.
 * Not a prop that `Field` passes on, which would replace the `aria-label` of a native field.
 */
export function useFieldLabel(
  id: string | undefined,
  labelledBy: string | undefined,
): string | undefined {
  const field = useContext(FieldLabelContext);
  return labelledBy ?? (field && field.id === id ? field.labelId : undefined);
}

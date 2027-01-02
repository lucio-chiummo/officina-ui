import { Checkbox as HuiCheckbox, Field, Label, Description } from '@headlessui/react';
import { useFieldLabel } from '@lib/fieldLabel';
import { useFieldsetDisabled } from '@lib/useFieldsetDisabled';
import { cn } from '@lib/utils/cn';
import { AriaSpan } from '@lib/withAria';
import { Check, Minus } from 'lucide-react';
import { forwardRef, useMemo, useRef, type FocusEventHandler } from 'react';

import { composeRefs } from '../_internal/floating';

export type CheckboxProps = {
  /** Controlled checked state. */
  checked?: boolean;
  /** Initial checked state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the new checked state on toggle. */
  onChange?: (checked: boolean) => void;
  /** Render the mixed/indeterminate visual state. */
  indeterminate?: boolean;
  /** Disable interaction and dim the control. */
  disabled?: boolean;
  /** Marks the field as required for validation styling and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  /** What a form submits under `name` when checked. Defaults to "on". */
  value?: string;
  /** Visible label beside the checkbox. */
  label?: string;
  /** Secondary helper text under the label. */
  description?: string;
  className?: string;
  /** Element id, also associates the label. */
  id?: string;
  /** Name for screen readers, in place of the visible `label`. */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  onBlur?: FocusEventHandler<HTMLElement>;
  onFocus?: FocusEventHandler<HTMLElement>;
};

export const Checkbox = forwardRef<HTMLElement, CheckboxProps>(function Checkbox(
  {
    checked,
    defaultChecked,
    onChange,
    indeterminate,
    disabled: disabledProp,
    'aria-required': ariaRequired,
    required = ariaRequired,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    name,
    value,
    label,
    description,
    className,
    id,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const ownRef = useRef<HTMLElement>(null);
  const setRef = useMemo(() => composeRefs(ref, ownRef), [ref]);
  const isFieldsetDisabled = useFieldsetDisabled(ownRef);
  const disabled = isFieldsetDisabled || disabledProp;
  const checkboxProps = {
    ...(id !== undefined ? { id } : {}),
    ...(name !== undefined ? { name } : {}),
    ...(value !== undefined ? { value } : {}),
    ...(checked !== undefined ? { checked } : {}),
    ...(defaultChecked !== undefined ? { defaultChecked } : {}),
    ...(onChange !== undefined ? { onChange } : {}),
    ...(disabled !== undefined ? { disabled } : {}),
    // Read as "partly checked", and sets data-indeterminate for the styles.
    ...(indeterminate ? { indeterminate } : {}),
    ...(required !== undefined ? { 'aria-required': required } : {}),
    ...(invalid !== undefined ? { 'aria-invalid': invalid } : {}),
    ...(onBlur !== undefined ? { onBlur } : {}),
    ...(onFocus !== undefined ? { onFocus } : {}),
  };

  const control = (
    <HuiCheckbox
      aria-label={ariaLabel}
      as={AriaSpan}
      describedBy={ariaDescribedBy}
      labelledBy={label || ariaLabel ? undefined : ariaLabelledBy}
      ref={setRef}
      {...checkboxProps}
      className={cn(
        'oui:group oui:relative oui:flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:rounded',
        'oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)]',
        'oui:transition-colors oui:duration-[var(--duration-fast)]',
        'oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2',
        'oui:data-[checked]:border-[var(--color-accent)] oui:data-[checked]:bg-[var(--color-accent)] oui:forced-colors:data-[checked]:bg-[Highlight]',
        'oui:data-[indeterminate]:border-[var(--color-accent)] oui:data-[indeterminate]:bg-[var(--color-accent)] oui:forced-colors:data-[indeterminate]:bg-[Highlight]',
        'oui:aria-[invalid=true]:border-[var(--color-danger)]',
        // Not `disabled:`, which only matches native fields, and this is a span.
        'oui:data-[disabled]:cursor-not-allowed oui:data-[disabled]:opacity-50',
        className,
      )}
    >
      {indeterminate ? (
        <Minus
          className="oui:size-2.5 oui:text-white oui:forced-colors:text-[HighlightText]"
          strokeWidth={3}
          aria-hidden="true"
        />
      ) : (
        <Check
          className="oui:hidden oui:size-2.5 oui:text-white oui:group-data-[checked]:block oui:forced-colors:text-[HighlightText]"
          strokeWidth={3}
          aria-hidden="true"
        />
      )}
    </HuiCheckbox>
  );

  if (!label) return control;

  return (
    <Field className="oui:flex oui:items-start oui:gap-2.5">
      <div className="oui:mt-0.5">{control}</div>
      <div className="oui:min-w-0">
        <Label
          {...(id !== undefined ? { htmlFor: id } : {})}
          className="oui:block oui:cursor-pointer oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)] oui:select-none"
        >
          {label}
        </Label>
        {description && (
          <Description className="oui:mt-0.5 oui:text-xs oui:text-[var(--color-fg-subtle)]">
            {description}
          </Description>
        )}
      </div>
    </Field>
  );
});

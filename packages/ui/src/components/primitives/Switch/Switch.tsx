import { Switch as HuiSwitch, Field, Label, Description } from '@headlessui/react';
import { cn } from '@lib/utils/cn';
import { AriaButton } from '@lib/withAria';
import { forwardRef, type FocusEventHandler } from 'react';

export type SwitchProps = {
  /** Controlled on/off state. */
  checked?: boolean;
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the new boolean state when toggled. */
  onChange?: (checked: boolean) => void;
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
  /** Visible label rendered beside the switch. */
  label?: string;
  /** Secondary helper text under the label. */
  description?: string;
  className?: string;
  /** Element id, also used to associate the label. */
  id?: string;
  /** Name for screen readers, in place of the visible `label`. */
  'aria-label'?: string;
  /** Id of an external element labelling the switch. */
  'aria-labelledby'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    checked,
    defaultChecked,
    onChange,
    disabled,
    'aria-required': ariaRequired,
    required = ariaRequired,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    name,
    label,
    description,
    className,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const switchProps = {
    ...(id !== undefined ? { id } : {}),
    ...(name !== undefined ? { name } : {}),
    ...(checked !== undefined ? { checked } : {}),
    ...(defaultChecked !== undefined ? { defaultChecked } : {}),
    ...(onChange !== undefined ? { onChange } : {}),
    ...(disabled !== undefined ? { disabled } : {}),
    ...(required !== undefined ? { 'aria-required': required } : {}),
    ...(invalid !== undefined ? { 'aria-invalid': invalid } : {}),
    ...(onBlur !== undefined ? { onBlur } : {}),
    ...(onFocus !== undefined ? { onFocus } : {}),
    ...(ariaLabelledby !== undefined
      ? { 'aria-labelledby': ariaLabelledby }
      : ariaLabel !== undefined
        ? { 'aria-label': ariaLabel }
        : {}),
  };

  const control = (
    <HuiSwitch
      as={AriaButton}
      describedBy={ariaDescribedBy}
      type="button"
      ref={ref}
      {...switchProps}
      className={cn(
        'oui:group oui:relative oui:inline-flex oui:h-6 oui:w-11 oui:shrink-0 oui:cursor-pointer oui:items-center oui:rounded-full',
        'oui:border-2 oui:border-transparent oui:bg-[var(--color-border-input)]',
        'oui:transition-colors oui:duration-[var(--duration-base)] oui:ease-[var(--ease-standard)]',
        'oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2',
        'oui:data-[checked]:bg-[var(--color-accent)] oui:forced-colors:data-[checked]:bg-[Highlight]',
        'oui:aria-[invalid=true]:outline oui:aria-[invalid=true]:outline-[var(--color-danger)]',
        'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'oui:pointer-events-none oui:inline-block oui:size-4 oui:rounded-full oui:bg-[var(--color-bg-base)] oui:shadow-sm oui:forced-colors:bg-[ButtonText] oui:forced-colors:group-data-[checked]:bg-[HighlightText]',
          'oui:ring-0 oui:transition-transform oui:duration-[var(--duration-base)] oui:ease-[var(--ease-standard)]',
          'oui:translate-x-0.5 oui:group-data-[checked]:translate-x-5',
          'oui:rtl:-translate-x-0.5 oui:rtl:group-data-[checked]:-translate-x-5',
        )}
      />
    </HuiSwitch>
  );

  if (!label) return control;

  return (
    <Field className="oui:flex oui:items-start oui:gap-3">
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

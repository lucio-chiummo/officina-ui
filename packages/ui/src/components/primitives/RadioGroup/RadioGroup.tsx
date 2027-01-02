import type { FocusEventHandler, ReactElement, ReactNode, Ref } from 'react';

import { Radio, RadioGroup as HeadlessRadioGroup } from '@headlessui/react';
import { useFieldLabel } from '@lib/fieldLabel';
import { mirrorArrowKeys } from '@lib/keyboard';
import { passFocusOn } from '@lib/passFocusOn';
import { useFieldsetDisabled } from '@lib/useFieldsetDisabled';
import { cn } from '@lib/utils/cn';
import { AriaDiv } from '@lib/withAria';
import { CheckCircle2 } from 'lucide-react';
import { forwardRef, useMemo, useRef } from 'react';

import { composeRefs } from '../_internal/floating';

export type RadioOption<T = string> = {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps<T = string> = {
  /** Radio options to choose from. */
  options: RadioOption<T>[];
  /** Currently selected value. */
  value: T;
  /** Called with the newly selected value. */
  onChange: (value: T) => void;
  /** Layout direction of the options. */
  orientation?: 'horizontal' | 'vertical';
  /** Plain radios or selectable cards. */
  variant?: 'plain' | 'card';
  name?: string;
  /** Disables every option. */
  disabled?: boolean;
  /** Element id, e.g. for wiring to a `FormControl` / external `<label>`. */
  id?: string;
  /** Marks the field as required for validation styling and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Accessible name when no visible label is present. */
  'aria-label'?: string;
  /** Id of the element that labels the group. */
  'aria-labelledby'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  className?: string;
  onBlur?: FocusEventHandler<HTMLElement>;
  onFocus?: FocusEventHandler<HTMLElement>;
};

function RadioGroupInner<T = string>(
  {
    options,
    value,
    onChange,
    orientation = 'vertical',
    variant = 'plain',
    name,
    disabled,
    id,
    'aria-required': ariaRequired,
    required = ariaRequired,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-label': ariaLabel,
    'aria-labelledby': labelledBy,
    'aria-describedby': ariaDescribedBy,
    className,
    onBlur,
    onFocus,
  }: RadioGroupProps<T>,
  ref: Ref<HTMLElement>,
) {
  const fieldLabel = useFieldLabel(id, undefined);
  const ownRef = useRef<HTMLElement>(null);
  const setRef = useMemo(() => composeRefs(passFocusOn, ref, ownRef), [ref]);
  const isFieldsetDisabled = useFieldsetDisabled(ownRef);
  const ariaLabelledby = labelledBy ?? (ariaLabel ? undefined : fieldLabel);
  return (
    <HeadlessRadioGroup
      as={AriaDiv}
      aria-label={ariaLabel}
      labelledBy={ariaLabelledby}
      describedBy={ariaDescribedBy}
      ref={setRef}
      {...(isFieldsetDisabled || disabled ? { disabled: true } : {})}
      onKeyDownCapture={mirrorArrowKeys}
      value={value}
      onChange={onChange}
      {...(name ? { name } : {})}
      {...(id !== undefined ? { id } : {})}
      {...(required !== undefined ? { 'aria-required': required } : {})}
      {...(invalid !== undefined ? { 'aria-invalid': invalid } : {})}
      {...(onBlur !== undefined ? { onBlur } : {})}
      {...(onFocus !== undefined ? { onFocus } : {})}
      className={cn(
        'oui:flex oui:gap-2',
        orientation === 'vertical' ? 'oui:flex-col' : 'oui:flex-row oui:flex-wrap',
        className,
      )}
    >
      {options.map((option) => (
        <Radio
          // Not the value, which can be an object.
          key={options.indexOf(option)}
          value={option.value}
          {...(option.disabled !== undefined ? { disabled: option.disabled } : {})}
          className={cn(
            'oui:group oui:flex oui:min-h-16 oui:cursor-pointer oui:items-start oui:gap-2 oui:rounded-[var(--radius-md)] oui:text-sm oui:transition-[background-color,border-color,box-shadow,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:outline-none oui:data-[disabled]:cursor-not-allowed oui:data-[disabled]:opacity-45 oui:data-[focus]:ring-2 oui:data-[focus]:ring-[var(--color-accent)] oui:data-[focus]:ring-offset-2 oui:data-[focus]:ring-offset-[var(--color-bg-base)]',
            variant === 'card'
              ? 'oui:min-w-48 oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:hover:border-[var(--color-border)] oui:data-[checked]:border-[var(--color-accent)] oui:data-[checked]:bg-[var(--color-accent)]/5 oui:data-[checked]:ring-2 oui:data-[checked]:ring-[var(--color-accent)]/20'
              : 'oui:p-1',
            variant === 'card' && invalid && 'oui:border-[var(--color-danger)]',
          )}
        >
          <span
            className={cn(
              'oui:mt-0.5 oui:flex oui:size-4 oui:items-center oui:justify-center oui:rounded-full oui:border oui:border-[var(--color-border-input)] oui:group-data-[checked]:border-[var(--color-accent)] oui:group-data-[checked]:bg-[var(--color-accent)] oui:forced-colors:group-data-[checked]:bg-[Highlight]',
              invalid && 'oui:border-[var(--color-danger)]',
            )}
          >
            <span className="oui:hidden oui:size-1.5 oui:rounded-full oui:bg-[var(--color-bg-base)] oui:group-data-[checked]:block oui:forced-colors:bg-[HighlightText]" />
          </span>
          {option.icon ? (
            <span className="oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-4">
              {option.icon}
            </span>
          ) : null}
          <span className="oui:min-w-0 oui:flex-1">
            <span className="oui:flex oui:items-center oui:gap-1 oui:font-medium oui:text-[var(--color-fg-base)]">
              {option.label}
              {variant === 'card' ? (
                <CheckCircle2 className="oui:hidden oui:size-4 oui:text-[var(--color-accent)] oui:group-data-[checked]:block" />
              ) : null}
            </span>
            {option.description ? (
              <span className="oui:block oui:text-xs oui:text-[var(--color-fg-subtle)]">
                {option.description}
              </span>
            ) : null}
          </span>
        </Radio>
      ))}
    </HeadlessRadioGroup>
  );
}

const ForwardedRadioGroup = forwardRef(RadioGroupInner);
ForwardedRadioGroup.displayName = 'RadioGroup';

/** The ref goes to the group. Its `focus()` focuses the option that the Tab key reaches. */
export const RadioGroup = ForwardedRadioGroup as <T = string>(
  props: RadioGroupProps<T> & { ref?: Ref<HTMLElement> },
) => ReactElement;

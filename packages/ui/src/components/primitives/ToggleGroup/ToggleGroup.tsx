import type { FocusEventHandler, ReactElement, ReactNode, Ref } from 'react';

import { useFieldLabel } from '@lib/fieldLabel';
import { onRadioGroupKeyDown } from '@lib/keyboard';
import { passFocusOn } from '@lib/passFocusOn';
import { cn } from '@lib/utils/cn';
import { forwardRef, useMemo } from 'react';

import { composeRefs } from '../_internal/floating';

export type ToggleOption<T extends string = string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};

type GroupProps = {
  /** Element id, applied to the group. */
  id?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the group. Not needed in a `Field`. */
  'aria-labelledby'?: string;
  /** Disables every option. */
  disabled?: boolean;
  /** Marks the group invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onFocus?: FocusEventHandler<HTMLDivElement>;
};

export type ToggleGroupProps<T extends string = string> = GroupProps &
  (
    | {
        /** Single-select mode — only one option active at a time. */
        type: 'single';
        /** The active option value (controlled). */
        value: T;
        /** Called with the newly selected value. */
        onChange: (value: T) => void;
        /** Toggle options to render. */
        options: ToggleOption<T>[];
        /** Extra classes for the toggle container. */
        className?: string;
        /** Accessible label for the group (maps to `aria-label`). */
        ariaLabel?: string;
      }
    | {
        /** Multi-select mode — any number of options active. */
        type: 'multiple';
        /** The active option values (controlled). */
        value: T[];
        /** Called with the next array of active values when any toggle flips. */
        onChange: (value: T[]) => void;
        /** Toggle options to render. */
        options: ToggleOption<T>[];
        /** Extra classes for the toggle container. */
        className?: string;
        /** Accessible label for the group (maps to `aria-label`). */
        ariaLabel?: string;
      }
  );

function ToggleGroupInner<T extends string = string>(
  props: ToggleGroupProps<T>,
  ref: Ref<HTMLDivElement>,
) {
  const setRef = useMemo(() => composeRefs(passFocusOn, ref), [ref]);
  const isInvalid = props.invalid ?? props['aria-invalid'];
  const ariaLabelledBy = useFieldLabel(props.id, props['aria-labelledby']);
  // Form libraries give nothing for a field without a default value.
  const chosen =
    props.type === 'single' ? [props.value] : ((props.value as T[] | null | undefined) ?? []);
  const active = (value: T) => chosen.includes(value);
  const toggle = (value: T) => {
    if (props.type === 'single') props.onChange(value);
    else
      props.onChange(active(value) ? chosen.filter((item) => item !== value) : [...chosen, value]);
  };
  // A radio group is one tab stop: the checked option, or the first when none is.
  const enabled = props.options.filter((option) => !option.disabled);
  const tabStop = (enabled.find((option) => active(option.value)) ?? enabled[0])?.value;
  return (
    <div
      ref={setRef}
      onKeyDown={props.type === 'single' ? onRadioGroupKeyDown : undefined}
      role={props.type === 'single' ? 'radiogroup' : 'group'}
      id={props.id}
      aria-label={props.ariaLabel}
      aria-labelledby={props.ariaLabel ? undefined : ariaLabelledBy}
      aria-describedby={props['aria-describedby']}
      aria-invalid={isInvalid ? true : undefined}
      onBlur={props.onBlur}
      onFocus={props.onFocus}
      className={cn(
        'oui:inline-flex oui:max-w-full oui:[scrollbar-width:thin] oui:overflow-x-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)]',
        isInvalid && 'oui:border-[var(--color-danger)]',
        props.className,
      )}
    >
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={props.disabled || option.disabled}
          tabIndex={props.type === 'single' && option.value !== tabStop ? -1 : undefined}
          aria-pressed={props.type === 'multiple' ? active(option.value) : undefined}
          aria-checked={props.type === 'single' ? active(option.value) : undefined}
          role={props.type === 'single' ? 'radio' : undefined}
          onClick={() => toggle(option.value)}
          className={cn(
            'oui:inline-flex oui:h-9 oui:shrink-0 oui:items-center oui:gap-2 oui:border-e oui:border-[var(--color-border)] oui:px-3 oui:text-sm oui:font-medium oui:text-[var(--color-fg-muted)] oui:last:border-e-0',
            'oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:-outline-offset-3 oui:focus-visible:outline-none oui:focus-visible:ring-inset oui:disabled:cursor-not-allowed oui:disabled:opacity-45',
            active(option.value) &&
              'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:hover:bg-[var(--color-accent-hover)] oui:hover:text-[var(--color-accent-contrast)] oui:focus-visible:ring-[var(--color-accent-contrast)] oui:forced-colors:focus-visible:outline-[HighlightText]!',
          )}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

const ForwardedToggleGroup = forwardRef(ToggleGroupInner);
ForwardedToggleGroup.displayName = 'ToggleGroup';

/** The ref goes to the group. Its `focus()` focuses the option that the Tab key reaches. */
export const ToggleGroup = ForwardedToggleGroup as <T extends string = string>(
  props: ToggleGroupProps<T> & { ref?: Ref<HTMLDivElement> },
) => ReactElement;

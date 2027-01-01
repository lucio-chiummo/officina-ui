import { useMessages } from '@lib/i18n/context';
import { numberInputText } from '@lib/i18n/messages';
import { clamp } from '@lib/utils/clamp';
import { cn } from '@lib/utils/cn';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { forwardRef, type FocusEventHandler, type KeyboardEvent } from 'react';

export type NumberInputProps = {
  /** Current value, or null when empty. */
  value: number | null;
  /** Called with the parsed value (null when cleared). */
  onChange: (value: number | null) => void;
  /** Minimum allowed value. */
  min?: number;
  /** Maximum allowed value. */
  max?: number;
  /** Increment/decrement step. Defaults to 1. */
  step?: number;
  /** Number of decimal places to enforce. */
  precision?: number;
  placeholder?: string;
  /** Unit suffix shown inside the field (e.g. "%"). */
  suffix?: string;
  /** Prefix shown inside the field (e.g. "$"). */
  prefix?: string;
  /** Show the stepper +/- buttons. */
  showSteppers?: boolean;
  /** Control size. */
  size?: 'sm' | 'md';
  disabled?: boolean;
  required?: boolean;
  className?: string;
  /** Accessible name when no visible label is present. */
  ariaLabel?: string;
  /** DOM id, e.g. for wiring to a `FormControl` / external `<label>`. */
  id?: string;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
};

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  {
    value,
    onChange,
    min,
    max,
    step = 1,
    precision,
    placeholder,
    suffix,
    prefix,
    showSteppers = true,
    size = 'md',
    disabled,
    required,
    className,
    ariaLabel,
    id,
    name,
    invalid,
    'aria-describedby': ariaDescribedBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const t = useMessages('numberInput', numberInputText);
  const commit = (next: number | null) =>
    onChange(next === null ? null : Number(clamp(next, min, max).toFixed(precision ?? 10)));
  const bump = (factor: number) => commit((value ?? 0) + step * factor);
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowUp') bump(1);
    if (event.key === 'ArrowDown') bump(-1);
    if (event.key === 'PageUp') bump(10);
    if (event.key === 'PageDown') bump(-10);
    if (event.key === 'Home' && min !== undefined) commit(min);
    if (event.key === 'End' && max !== undefined) commit(max);
  };
  return (
    <div className={cn('oui:relative', className)}>
      {prefix ? (
        <span className="oui:absolute oui:start-3 oui:top-1/2 oui:-translate-y-1/2 oui:text-sm oui:text-[var(--color-fg-subtle)]">
          {prefix}
        </span>
      ) : null}
      <input
        ref={ref}
        id={id}
        name={name}
        type="number"
        role="spinbutton"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value ?? undefined}
        aria-invalid={invalid ? true : undefined}
        aria-required={required ? true : undefined}
        aria-describedby={ariaDescribedBy}
        value={value ?? ''}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        data-density-control="input"
        data-density-size={size}
        onKeyDown={keyDown}
        onChange={(event) => commit(event.target.value === '' ? null : Number(event.target.value))}
        onBlur={onBlur}
        onFocus={onFocus}
        className={cn(
          'officina-number-input oui:block oui:w-full oui:appearance-none oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)] oui:outline-none',
          'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:disabled:opacity-50',
          'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]/15',
          size === 'sm' ? 'oui:h-8 oui:px-2 oui:text-xs' : 'oui:h-9 oui:px-3 oui:text-sm',
          prefix && 'oui:ps-7',
          showSteppers ? 'oui:pe-14' : suffix ? 'oui:pe-10' : undefined,
        )}
      />
      {suffix ? (
        <span
          className={cn(
            'oui:absolute oui:top-1/2 oui:-translate-y-1/2 oui:text-sm oui:text-[var(--color-fg-subtle)]',
            showSteppers ? 'oui:end-10' : 'oui:end-3',
          )}
        >
          {suffix}
        </span>
      ) : null}
      {showSteppers ? (
        <span className="oui:absolute oui:end-1 oui:top-1 oui:bottom-1 oui:flex oui:w-7 oui:flex-col oui:overflow-hidden oui:rounded-[var(--radius-sm)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)]">
          <button
            type="button"
            aria-label={t.increment}
            // Like the browser's own spinners: the input is a spinbutton that takes the
            // arrow keys, so these are for the pointer only (WCAG 2.5.8, equivalent control).
            tabIndex={-1}
            aria-hidden="true"
            disabled={disabled}
            onClick={() => bump(1)}
            className="oui:flex oui:flex-1 oui:cursor-pointer oui:items-center oui:justify-center oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
          >
            <ChevronUp className="oui:size-3" />
          </button>
          <button
            type="button"
            aria-label={t.decrement}
            // Like the browser's own spinners: the input is a spinbutton that takes the
            // arrow keys, so these are for the pointer only (WCAG 2.5.8, equivalent control).
            tabIndex={-1}
            aria-hidden="true"
            disabled={disabled}
            onClick={() => bump(-1)}
            className="oui:flex oui:flex-1 oui:cursor-pointer oui:items-center oui:justify-center oui:border-t oui:border-[var(--color-border)] oui:text-[var(--color-fg-muted)] oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
          >
            <ChevronDown className="oui:size-3" />
          </button>
        </span>
      ) : null}
    </div>
  );
});

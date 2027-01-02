import { useMessages } from '@lib/i18n/context';
import { numberInputText } from '@lib/i18n/messages';
import { clamp } from '@lib/utils/clamp';
import { cn } from '@lib/utils/cn';
import { readCommaNumber } from '@lib/utils/read-comma-number';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { forwardRef, useState, type FocusEventHandler, type KeyboardEvent } from 'react';

export type NumberInputProps = {
  /** Current value, or null when empty. */
  value: number | null;
  /**
   * Called with the parsed value (null when cleared), always between `min` and `max`. While the user
   * types a number outside of them, it waits until they leave the field or press Enter.
   */
  onChange: (value: number | null) => void;
  /** Minimum allowed value. */
  min?: number;
  /** Maximum allowed value. */
  max?: number;
  /**
   * Increment/decrement step. Defaults to 1.
   * @default 1
   */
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
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
};

/** Space in rem for a prefix or suffix of several characters that starts `offset` from the edge. */
const textRoom = (text: string, offset: number) => offset + 0.5 + text.length * 0.65;

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  {
    value: valueProp,
    onChange,
    min,
    max,
    step: stepProp,
    precision,
    placeholder,
    suffix,
    prefix,
    showSteppers = true,
    size = 'md',
    disabled,
    required,
    'aria-required': ariaRequired,
    className,
    ariaLabel,
    id,
    name,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const t = useMessages('numberInput', numberInputText);
  const step = stepProp ?? 1;
  // The browser refuses to send numbers between two steps. 1.25 is fine with two decimals.
  const nativeStep =
    stepProp ?? (precision ? Number((10 ** -precision).toFixed(precision)) : undefined);
  // The first digit of 25 can be too small. It is kept here instead of being changed at once.
  const [draft, setDraft] = useState<number | null>(null);
  // Form libraries give NaN for an empty field.
  const value = Number.isNaN(valueProp) ? null : valueProp;
  const shown = draft ?? value;
  const commit = (next: number | null) => {
    setDraft(null);
    onChange(next === null ? null : Number(clamp(next, min, max).toFixed(precision ?? 10)));
  };
  const type = (text: string) => {
    const next = text === '' ? null : Number(text);
    if (next === null || clamp(next, min, max) === next) commit(next);
    else setDraft(next);
  };
  const settle = () => {
    if (draft !== null) commit(draft);
  };
  const bump = (factor: number) => commit((shown ?? 0) + step * factor);
  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') settle();
    const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
    const edge = { Home: min, End: max }[event.key];
    if (steps === undefined && edge === undefined) return;
    // The browser steps a number field on the arrow keys too, which would count each press twice.
    event.preventDefault();
    if (steps !== undefined) bump(steps);
    else if (edge !== undefined) commit(edge);
  };
  // The classes leave room for one character, such as "$" or "%". "CHF" and "hours" need more.
  const room = {
    ...(prefix &&
      prefix.length > 1 && { paddingInlineStart: `calc(${textRoom(prefix, 0.75)}rem)` }),
    ...(suffix &&
      suffix.length > 1 && {
        paddingInlineEnd: `calc(${textRoom(suffix, showSteppers ? 2.5 : 0.75)}rem)`,
      }),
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
        aria-valuenow={shown ?? undefined}
        aria-invalid={invalid ? true : undefined}
        aria-required={(required ?? ariaRequired) ? true : undefined}
        aria-describedby={ariaDescribedBy}
        value={shown ?? ''}
        min={min}
        max={max}
        step={nativeStep ?? step}
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        data-density-control="input"
        data-density-size={size}
        style={room}
        onKeyDown={keyDown}
        onChange={(event) => type(event.target.value)}
        onPaste={(event) => {
          const pasted = readCommaNumber(event.clipboardData.getData('text'));
          // The browser only takes a decimal point. It would leave the comma out of "12,50".
          if (pasted === null) return;
          event.preventDefault();
          type(pasted);
        }}
        onBlur={(event) => {
          settle();
          onBlur?.(event);
        }}
        onFocus={onFocus}
        className={cn(
          'officina-number-input oui:block oui:w-full oui:appearance-none oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)] oui:outline-none',
          'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:disabled:opacity-50',
          'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-2 oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]',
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

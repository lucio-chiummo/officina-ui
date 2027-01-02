import { useFieldLabel } from '@lib/fieldLabel';
import { useMessages } from '@lib/i18n/context';
import { commonText, swatchPickerText } from '@lib/i18n/messages';
import { onRadioGroupKeyDown } from '@lib/keyboard';
import { passFocusOn } from '@lib/passFocusOn';
import { cn } from '@lib/utils/cn';
import { readHex } from '@lib/utils/read-hex';
import { Check } from 'lucide-react';
import { forwardRef, useMemo, type FocusEventHandler } from 'react';

import { composeRefs } from '../_internal/floating';

export type Swatch = { value: string; label?: string };

export type SwatchPickerProps = {
  /** Selectable swatches — hex strings or `{ value, label }` objects. */
  swatches: Array<string | Swatch>;
  /** Currently selected swatch value (controlled). */
  value: string;
  /** Called with the newly selected swatch value. */
  onChange: (value: string) => void;
  /** Swatch size. Defaults to `'md'`. */
  size?: 'sm' | 'md';
  /** Append a native color input for arbitrary values. */
  allowCustom?: boolean;
  /** Extra classes for the picker container. */
  className?: string;
  /** Accessible label for the swatch group. */
  'aria-label'?: string;
  /** Id of the element that labels the group. Not needed in a `Field`. */
  'aria-labelledby'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Element id, applied to the group. */
  id?: string;
  /** Disables every swatch. */
  disabled?: boolean;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onFocus?: FocusEventHandler<HTMLDivElement>;
};

function normalize(swatch: string | Swatch): Swatch {
  return typeof swatch === 'string' ? { value: swatch } : swatch;
}

/**
 * Controlled color/accent preset selector. Domain-neutral — the app wires
 * `value`/`onChange` to its own theme state (e.g. brand accent color).
 * The ref goes to the group. Its `focus()` focuses the swatch that the Tab key reaches.
 */
export const SwatchPicker = forwardRef<HTMLDivElement, SwatchPickerProps>(function SwatchPicker(
  {
    swatches,
    value: valueProp,
    onChange,
    size = 'md',
    allowCustom = false,
    className,
    'aria-label': ariaLabelProp,
    'aria-labelledby': labelledBy,
    'aria-describedby': ariaDescribedBy,
    id,
    disabled,
    onBlur,
    onFocus,
  },
  ref,
) {
  // Form libraries give nothing for a field without a default value.
  const value = (valueProp as string | null | undefined) ?? '';
  const setRef = useMemo(() => composeRefs(passFocusOn, ref), [ref]);
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('swatchPicker', swatchPickerText);
  const common = useMessages('common', commonText);
  const ariaLabel = ariaLabelProp ?? t.label;
  const dot = size === 'sm' ? 'oui:size-6' : 'oui:size-8';
  const normalized = value.toLowerCase();
  const options = swatches.map(normalize);
  // A radio group is one tab stop: the selected swatch, or the first when none is.
  const tabStop = Math.max(
    0,
    options.findIndex((swatch) => swatch.value.toLowerCase() === normalized),
  );

  return (
    // Focus is on the swatches, one tab stop together.
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus
    <div
      ref={setRef}
      role="radiogroup"
      onKeyDown={onRadioGroupKeyDown}
      id={id}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelProp ? undefined : ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onBlur={onBlur}
      onFocus={onFocus}
      className={cn('oui:flex oui:flex-wrap oui:items-center oui:gap-2', className)}
    >
      {options.map((swatch, index) => {
        const selected = swatch.value.toLowerCase() === normalized;
        return (
          <button
            key={swatch.value}
            type="button"
            role="radio"
            disabled={disabled}
            tabIndex={index === tabStop ? 0 : -1}
            aria-checked={selected}
            aria-label={swatch.label ?? swatch.value}
            title={swatch.label ?? swatch.value}
            onClick={() => onChange(swatch.value)}
            style={{ backgroundColor: swatch.value }}
            className={cn(
              dot,
              'oui:relative oui:inline-flex oui:items-center oui:justify-center oui:rounded-full oui:transition-transform oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
              'oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-4 oui:focus-visible:ring-offset-[var(--color-bg-base)] oui:focus-visible:outline-none',
              selected
                ? 'oui:ring-2 oui:ring-[var(--color-fg-base)] oui:ring-offset-2 oui:ring-offset-[var(--color-bg-base)]'
                : 'oui:enabled:hover:scale-110',
            )}
          >
            {selected ? (
              <Check className="oui:size-3.5 oui:text-white oui:drop-shadow" strokeWidth={3} />
            ) : null}
          </button>
        );
      })}
      {allowCustom ? (
        <label
          className={cn(
            dot,
            'oui:relative oui:inline-flex oui:cursor-pointer oui:items-center oui:justify-center oui:overflow-hidden oui:rounded-full oui:border oui:border-[var(--color-border-strong)]',
            // The input itself is invisible.
            'oui:has-focus-visible:outline-2 oui:has-focus-visible:outline-offset-2 oui:has-focus-visible:outline-[var(--color-accent)]',
            'oui:has-disabled:cursor-not-allowed oui:has-disabled:opacity-50',
            'oui:bg-[conic-gradient(from_0deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]',
          )}
          title={common.customColor}
        >
          <input
            type="color"
            disabled={disabled}
            // It takes nothing else, such as "#abc" or "red".
            value={readHex(value, true) ?? '#000000'}
            aria-label={common.customColor}
            onChange={(event) => onChange(event.target.value)}
            className="oui:absolute oui:inset-0 oui:cursor-pointer oui:opacity-0 oui:disabled:cursor-not-allowed"
          />
        </label>
      ) : null}
    </div>
  );
});

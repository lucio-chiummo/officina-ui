import { useFieldLabel } from '@lib/fieldLabel';
import { useMessages } from '@lib/i18n/context';
import { sliderText } from '@lib/i18n/messages';
import { passFocusOn } from '@lib/passFocusOn';
import { useDirection } from '@lib/useDirection';
import { useFieldsetDisabled } from '@lib/useFieldsetDisabled';
import { cn } from '@lib/utils/cn';
import * as RadixSlider from '@radix-ui/react-slider';
import { forwardRef, useId, useMemo, useRef, type FocusEventHandler } from 'react';

import { composeRefs } from '../_internal/floating';

type SliderValueChange = {
  bivarianceHack(value: number[]): void;
}['bivarianceHack'];

export type SliderProps = {
  /** Current thumb value(s). One entry per thumb. */
  value: number[];
  /** Called with the updated value array as thumbs move. */
  onValueChange: SliderValueChange;
  /** Minimum value. Defaults to 0. */
  min?: number;
  /** Maximum value. Defaults to 100. */
  max?: number;
  /** Step increment. Defaults to 1. */
  step?: number;
  /** Visible label above the track. */
  label?: string;
  className?: string;
  /** Format a raw value for display (e.g. add a "$"). */
  formatValue?: (n: number) => string;
  /** Element id, e.g. for wiring to a `FormControl` / external `<label>`. */
  id?: string;
  /** Form field name. With several thumbs, the form sends one entry for each as `name[]`. */
  name?: string;
  disabled?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLSpanElement>;
  onFocus?: FocusEventHandler<HTMLSpanElement>;
};

/** The ref goes to the slider. Its `focus()` focuses the first thumb. */
export const Slider = forwardRef<HTMLSpanElement, SliderProps>(function Slider(
  {
    value: valueProp,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    label,
    className,
    formatValue,
    id,
    name,
    disabled: disabledProp,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  // Form libraries give nothing for a field without a default value.
  const value = (valueProp as number[] | null | undefined) ?? [min];
  const setRef = useMemo(() => composeRefs(passFocusOn, ref), [ref]);
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('slider', sliderText);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const direction = useDirection(wrapperRef);
  const isFieldsetDisabled = useFieldsetDisabled(wrapperRef);
  const disabled = isFieldsetDisabled || disabledProp;
  const generatedId = useId();
  const sliderId = id ?? generatedId;
  const fmt = formatValue ?? ((n: number) => String(n));
  return (
    <div ref={wrapperRef} className={cn('oui:flex oui:flex-col oui:gap-2', className)}>
      {label ? (
        <div className="oui:flex oui:items-baseline oui:justify-between oui:gap-3">
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- the thumb itself is reached with Tab */}
          <label
            htmlFor={sliderId}
            // A thumb is no native field, so the browser does not focus it.
            onClick={() =>
              wrapperRef.current?.querySelector<HTMLElement>('[role="slider"]')?.focus()
            }
            className="oui:min-w-0 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]"
          >
            {label}
          </label>
          <span className="oui:shrink-0 oui:text-xs oui:text-[var(--color-fg-muted)]">
            {value.map(fmt).join(' – ')}
          </span>
        </div>
      ) : null}
      <RadixSlider.Root
        ref={setRef}
        {...(name !== undefined ? { name } : {})}
        {...(disabled !== undefined ? { disabled } : {})}
        dir={direction}
        value={value}
        onValueChange={(next) => onValueChange(next)}
        min={min}
        max={max}
        step={step}
        className="oui:relative oui:flex oui:h-5 oui:w-full oui:touch-none oui:items-center oui:select-none oui:data-[disabled]:cursor-not-allowed oui:data-[disabled]:opacity-50"
      >
        <RadixSlider.Track className="oui:relative oui:h-1 oui:grow oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:forced-colors:bg-[GrayText]">
          <RadixSlider.Range className="oui:absolute oui:h-full oui:rounded-full oui:bg-[var(--color-accent)] oui:forced-colors:bg-[Highlight]" />
        </RadixSlider.Track>
        {value.map((current, i) => (
          <RadixSlider.Thumb
            // eslint-disable-next-line react/no-array-index-key -- thumb count is fixed by parent state
            key={i}
            id={i === 0 ? sliderId : `${sliderId}-${String(i + 1)}`}
            aria-label={label ? (value.length > 1 ? t.thumbOf(label, i + 1) : label) : t.thumb}
            aria-labelledby={
              label || !ariaLabelledBy
                ? undefined
                : value.length > 1
                  ? `${ariaLabelledBy} ${i === 0 ? sliderId : `${sliderId}-${String(i + 1)}`}`
                  : ariaLabelledBy
            }
            aria-valuetext={formatValue?.(current)}
            aria-invalid={invalid ? true : undefined}
            aria-describedby={ariaDescribedBy}
            onBlur={onBlur}
            onFocus={onFocus}
            className={cn(
              'oui:block oui:size-4 oui:rounded-full oui:border-2 oui:border-[var(--color-accent)] oui:bg-[var(--color-bg-base)] oui:shadow oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2 oui:focus-visible:ring-offset-[var(--color-bg-base)] oui:focus-visible:outline-none',
              'oui:aria-[invalid=true]:border-[var(--color-danger)]',
            )}
          />
        ))}
      </RadixSlider.Root>
    </div>
  );
});

import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { ratingText } from '@lib/i18n/messages';
import { directionOf } from '@lib/useDirection';
import { useFieldsetDisabled } from '@lib/useFieldsetDisabled';
import { cn } from '@lib/utils/cn';
import { Star } from 'lucide-react';
import { forwardRef, useMemo, useRef, type FocusEventHandler, type MouseEvent } from 'react';

import { composeRefs } from '../_internal/floating';

export type RatingProps = {
  /** Current rating value. */
  value: number;
  /** Called with the chosen value; omit for a read-only display. */
  onChange?: (value: number) => void;
  /** Number of stars. Defaults to 5. */
  max?: number;
  /** Selectable granularity: whole or half stars. */
  precision?: 1 | 0.5;
  /** Accessible label for the rating group. */
  label?: string;
  /** Render as a non-interactive display. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Star size. */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  /** Element id, applied to the rating group. */
  id?: string;
  /** Form field name. The form sends the number of stars. */
  name?: string;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLDivElement>;
  onFocus?: FocusEventHandler<HTMLDivElement>;
};

const starSize = {
  sm: 'oui:size-4',
  md: 'oui:size-5',
  lg: 'oui:size-6',
} as const;

/** Whether a click is on the half of the star that fills first. */
function inFirstHalf(event: MouseEvent<HTMLElement>): boolean {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const fromLeft = event.clientX - left;
  return directionOf(event.currentTarget) === 'rtl' ? fromLeft > width / 2 : fromLeft < width / 2;
}

export const Rating = forwardRef<HTMLDivElement, RatingProps>(function Rating(
  {
    value: valueProp,
    onChange,
    max = 5,
    precision = 1,
    label: labelProp,
    readOnly,
    disabled,
    size = 'md',
    className,
    id,
    name,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('rating', ratingText);
  const label = labelProp ?? t.label;
  const ownRef = useRef<HTMLDivElement>(null);
  const setRef = useMemo(() => composeRefs(ref, ownRef), [ref]);
  const isFieldsetDisabled = useFieldsetDisabled(ownRef);
  const isDisabled = isFieldsetDisabled || Boolean(disabled);
  // Form libraries give nothing, or NaN, for an empty field.
  const value = valueProp || 0;
  const interactive = !readOnly && !isDisabled && Boolean(onChange);

  return (
    // The stars are next to the slider, not in it: a slider must not hold other controls.
    <div
      role="presentation"
      className={cn(
        'oui:relative oui:inline-flex oui:gap-1',
        isDisabled && 'oui:cursor-not-allowed oui:opacity-50',
        invalid && 'oui:rounded',
        className,
      )}
      onMouseDown={(event) => {
        if (!interactive) return;
        // A click on a star leaves the keyboard on the slider.
        event.preventDefault();
        ownRef.current?.focus();
      }}
    >
      <div
        ref={setRef}
        id={id}
        role="slider"
        aria-label={label}
        aria-labelledby={labelProp ? undefined : ariaLabelledBy}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-readonly={readOnly || undefined}
        aria-disabled={isDisabled || undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={ariaDescribedBy}
        tabIndex={interactive ? 0 : -1}
        onBlur={onBlur}
        onFocus={onFocus}
        onKeyDown={(event) => {
          if (!interactive || !onChange) return;
          // In right-to-left text the stars fill from the right, so the arrows swap.
          const rtl = directionOf(event.currentTarget) === 'rtl';
          const up = rtl ? 'ArrowLeft' : 'ArrowRight';
          const down = rtl ? 'ArrowRight' : 'ArrowLeft';
          let next: number;
          if (event.key === up || event.key === 'ArrowUp') next = Math.min(max, value + precision);
          else if (event.key === down || event.key === 'ArrowDown')
            next = Math.max(0, value - precision);
          else if (['Home', 'Backspace', 'Delete'].includes(event.key)) next = 0;
          else if (event.key === 'End') next = max;
          else return;
          // These keys scroll the page too.
          event.preventDefault();
          onChange(next);
        }}
        className={cn(
          'oui:pointer-events-none oui:absolute oui:inset-0 oui:rounded-[inherit] oui:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]',
          invalid && 'oui:focus-visible:ring-[var(--color-danger)]',
        )}
      />
      {Array.from({ length: max }, (_, index) => index + 1).map((star) => {
        const fill = value >= star ? 'full' : value >= star - 0.5 ? 'half' : 'empty';
        return (
          // The slider takes the keyboard and announces the value, so the stars are for
          // the mouse only: hidden from assistive technology and out of the tab order.
          <button
            key={`star-${String(star)}`}
            type="button"
            aria-hidden="true"
            disabled={!interactive}
            data-fill={fill}
            onClick={(event) => {
              if (!interactive) return;
              const next = precision === 0.5 && inFirstHalf(event) ? star - 0.5 : star;
              onChange?.(value === next ? 0 : next);
            }}
            className={cn(
              'oui:relative oui:text-[var(--color-warning)]',
              interactive
                ? 'oui:cursor-pointer'
                : isDisabled
                  ? 'oui:cursor-not-allowed'
                  : 'oui:cursor-default',
            )}
            tabIndex={-1}
          >
            <Star className={starSize[size]} fill={fill === 'full' ? 'currentColor' : 'none'} />
            {fill === 'half' ? (
              <span className="oui:absolute oui:inset-y-0 oui:start-0 oui:flex oui:w-1/2 oui:items-center oui:overflow-hidden">
                <Star className={cn(starSize[size], 'oui:shrink-0')} fill="currentColor" />
              </span>
            ) : null}
          </button>
        );
      })}
      <FormValue name={name} values={[value]} disabled={disabled} />
    </div>
  );
});

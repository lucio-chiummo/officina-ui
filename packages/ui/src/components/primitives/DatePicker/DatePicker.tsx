import type { Locale } from 'date-fns';
import type { DateRange } from 'react-day-picker';

import { DayPicker } from '@lib/DayPicker';
import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages, useOfficina } from '@lib/i18n/context';
import { datePickerText } from '@lib/i18n/messages';
import { LocalText } from '@lib/LocalText';
import { cn } from '@lib/utils/cn';
import 'react-day-picker/style.css';
import { validDate, validRange } from '@lib/utils/valid-date';
import { format } from 'date-fns';
import { forwardRef, useId, type FocusEventHandler } from 'react';

import { Popover } from '../Popover';
import { dayPickerClassNames } from './dayPickerStyles';

type SharedProps = {
  /** date-fns locale for the shown date and the calendar. Defaults to US English. */
  locale?: Locale;
  /** Field label shown above the input. */
  label?: string;
  /** Extra classes for the field wrapper. */
  className?: string;
  /** Element id, also used to associate the label. */
  id?: string;
  /**
   * Form field name. The form sends the day as `2026-01-31`, and a range as two entries: its start
   * and its end.
   */
  name?: string;
  disabled?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /**
   * Name for screen readers, which also read the chosen date. Use it when the label on the page is
   * not the `label` of this component.
   */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

type SingleProps = SharedProps & {
  /** Single-date selection mode (default). */
  mode?: 'single';
  /** Selected date, or `undefined` when empty (controlled). */
  value: Date | undefined;
  /** Called with the newly selected date. */
  onChange: (date: Date | undefined) => void;
  /** Placeholder text when no date is selected. */
  placeholder?: string;
};

type RangeProps = SharedProps & {
  /** Date-range selection mode. */
  mode: 'range';
  /** Selected start/end range, or `undefined` when empty (controlled). */
  value: DateRange | undefined;
  /** Called with the newly selected range. */
  onChange: (range: DateRange | undefined) => void;
  /** Placeholder text when no range is selected. */
  placeholder?: string;
};

export type DatePickerProps = SingleProps | RangeProps;

/** The local date, such as "Jan 1, 2026". Not toISOString: that is the UTC date, a day off near midnight. */
function show(date: Date | undefined, locale: Locale | undefined): string {
  return date ? format(date, 'PP', locale ? { locale } : undefined) : '';
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(
  function DatePicker(props, ref) {
    const t = useMessages('datePicker', datePickerText);
    const { dateLocale } = useOfficina();
    const locale = props.locale ?? dateLocale;
    const generatedId = useId();
    const id = props.id ?? generatedId;
    const ariaLabelledBy = useFieldLabel(props.id, props['aria-labelledby']);
    const range = props.mode === 'range' ? validRange(props.value ?? {}) : undefined;
    const day = props.mode === 'range' ? undefined : validDate(props.value);
    const display = range?.from
      ? `${show(range.from, locale)} → ${show(range.to, locale) || '…'}`
      : show(day, locale);

    return (
      <div className={cn('oui:flex oui:flex-col oui:gap-1.5', props.className)}>
        {props.label ? (
          <label
            id={`${id}-label`}
            htmlFor={id}
            className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]"
          >
            {props.label}
          </label>
        ) : null}
        <FormValue
          name={props.name}
          values={(range ? [range.from, range.to] : [day]).map(
            (date) => date && format(date, 'yyyy-MM-dd'),
          )}
          disabled={props.disabled}
        />
        <Popover
          trigger={
            <button
              ref={ref}
              id={id}
              type="button"
              disabled={props.disabled}
              // The label alone would hide the chosen date from screen readers.
              aria-label={props['aria-label']}
              aria-labelledby={
                props['aria-label']
                  ? `${id} ${id}-value`
                  : props.label
                    ? `${id}-label ${id}-value`
                    : ariaLabelledBy
                      ? `${ariaLabelledBy} ${id}-value`
                      : undefined
              }
              aria-describedby={props['aria-describedby']}
              onBlur={props.onBlur}
              onFocus={props.onFocus}
              className={cn(
                'oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-start oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:focus:outline-none oui:focus-visible:border-[var(--color-accent)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/20',
                (props.invalid ?? props['aria-invalid']) &&
                  'oui:border-[var(--color-danger)] oui:focus-visible:border-[var(--color-danger)] oui:focus-visible:ring-[var(--color-danger)]',
                'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
              )}
            >
              <LocalText id={`${id}-value`}>
                {display || (props.placeholder ?? t.placeholder)}
              </LocalText>
            </button>
          }
          className={
            props.mode === 'range' ? 'oui:max-w-[96vw] oui:p-3' : 'oui:w-[min(360px,94vw)] oui:p-3'
          }
        >
          {({ close }) =>
            props.mode === 'range' ? (
              <DayPicker
                mode="range"
                // Focus starts on the selected day, or today: the popover would take the first button.
                // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just opened the calendar
                autoFocus
                defaultMonth={range?.from}
                selected={props.value && range}
                onSelect={props.onChange}
                numberOfMonths={2}
                classNames={dayPickerClassNames}
                {...(locale ? { locale } : {})}
              />
            ) : (
              <DayPicker
                mode="single"
                // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just opened the calendar
                autoFocus
                defaultMonth={day}
                selected={day}
                onSelect={(date) => {
                  props.onChange(date);
                  close();
                }}
                classNames={dayPickerClassNames}
                {...(locale ? { locale } : {})}
              />
            )
          }
        </Popover>
      </div>
    );
  },
);

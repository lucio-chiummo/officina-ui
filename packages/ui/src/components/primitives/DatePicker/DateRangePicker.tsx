import type { Locale } from 'date-fns';
import type { DateRange } from 'react-day-picker';

import { DayPicker } from '@lib/DayPicker';
import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages, useOfficina } from '@lib/i18n/context';
import { datePickerText } from '@lib/i18n/messages';
import { LocalText } from '@lib/LocalText';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { validRange } from '@lib/utils/valid-date';
import { format } from 'date-fns';
import { Calendar } from 'lucide-react';
import { forwardRef, useId, useState, type FocusEventHandler } from 'react';

import { Button } from '../Button';
import { Popover } from '../Popover';
import { dayPickerClassNames } from './dayPickerStyles';

export type { DateRange } from 'react-day-picker';

export type DateRangePickerProps = {
  /** Selected range ({ from, to }). */
  value: DateRange;
  /** Called with the new range on selection. */
  onChange: (value: DateRange) => void;
  /** Quick-select preset ranges shown beside the calendar. */
  presets?: { label: string; range: DateRange }[];
  /** Earliest selectable date. */
  minDate?: Date;
  /** Latest selectable date. */
  maxDate?: Date;
  /** Placeholder for the trigger input when empty. */
  placeholder?: string;
  /** date-fns locale for labels and formatting. */
  locale?: Locale;
  className?: string;
  /** Render the calendar inline instead of in a popover. */
  inline?: boolean;
  disabled?: boolean;
  /** Element id, applied to the button. */
  id?: string;
  /** Form field name. The form sends two entries, the start and the end, as `2026-01-31`. */
  name?: string;
  /** Marks the field invalid for validation styling. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Name for screen readers, which also read the chosen range, when no label is visible. */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

function formatRange(value: DateRange, placeholder?: string, locale?: Locale) {
  const opts = locale ? { locale } : undefined;
  if (!value.from) return placeholder ?? '';
  if (!value.to) return format(value.from, 'MMM d, yyyy', opts);
  return `${format(value.from, 'MMM d', opts)} - ${format(value.to, 'MMM d, yyyy', opts)}`;
}

/** The ref goes to the button, which an `inline` picker does not have. */
export const DateRangePicker = forwardRef<HTMLButtonElement, DateRangePickerProps>(
  function DateRangePicker(
    {
      value: valueProp,
      onChange,
      presets = [],
      minDate,
      maxDate,
      placeholder,
      locale: localeProp,
      className,
      inline = false,
      disabled: isDisabled,
      id: idProp,
      name,
      'aria-invalid': ariaInvalid,
      invalid = ariaInvalid,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-labelledby': labelledBy,
      onBlur,
      onFocus,
    },
    ref,
  ) {
    // Form libraries give nothing for a field without a default value.
    const value = validRange(valueProp ?? { from: undefined });
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const ariaLabelledBy = useFieldLabel(idProp, labelledBy);
    const presetKeys = uniqueKeys(presets.map((preset) => preset.label));
    const { dateLocale } = useOfficina();
    const t = useMessages('datePicker', datePickerText);
    const locale = localeProp ?? dateLocale;
    const [open, setOpen] = useState(false);
    const disabled = [
      minDate ? { before: minDate } : false,
      maxDate ? { after: maxDate } : false,
    ].filter(Boolean);
    const content = (
      <div className="oui:flex oui:flex-col oui:gap-3 oui:p-4 oui:md:flex-row">
        {presets.length ? (
          <div className="oui:flex oui:min-w-36 oui:flex-col oui:gap-1 oui:border-e oui:border-[var(--color-border)] oui:pe-3">
            {presets.map((preset, index) => (
              <button
                key={presetKeys[index]}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  onChange(preset.range);
                  setOpen(false);
                }}
                className="oui:rounded-md oui:px-2 oui:py-1.5 oui:text-start oui:text-sm oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:enabled:hover:bg-[var(--color-bg-muted)] oui:disabled:cursor-not-allowed oui:disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
        ) : null}
        <DayPicker
          mode="range"
          // In the popover, focus starts on the selected day, or today.
          // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just opened the calendar
          autoFocus={!inline}
          defaultMonth={value.from}
          resetOnSelect
          selected={value}
          onSelect={(range) => {
            const next = range ?? { from: undefined, to: undefined };
            onChange(next);
            if (next.from && next.to) setOpen(false);
          }}
          numberOfMonths={2}
          disabled={isDisabled ? true : disabled}
          classNames={dayPickerClassNames}
          {...(locale ? { locale } : {})}
        />
      </div>
    );

    const formValue = (
      <FormValue
        name={name}
        values={[value.from, value.to].map((date) => date && format(date, 'yyyy-MM-dd'))}
        disabled={isDisabled}
      />
    );

    if (inline) {
      return (
        <div className={cn('oui:w-full', className)}>
          {formValue}
          {content}
        </div>
      );
    }

    return (
      <>
        {formValue}
        <Popover
          open={open}
          onOpenChange={setOpen}
          trigger={
            <Button
              ref={ref}
              id={id}
              variant="secondary"
              // The label alone would hide the chosen range from screen readers.
              aria-label={ariaLabel}
              aria-labelledby={
                ariaLabel
                  ? `${id} ${id}-value`
                  : ariaLabelledBy
                    ? `${ariaLabelledBy} ${id}-value`
                    : undefined
              }
              aria-describedby={ariaDescribedBy}
              onBlur={onBlur}
              onFocus={onFocus}
              {...(isDisabled !== undefined ? { disabled: isDisabled } : {})}
              className={cn(
                'oui:w-full oui:justify-start oui:border-[var(--color-border-input)] oui:font-normal',
                invalid && 'oui:border-[var(--color-danger)]',
                className,
              )}
            >
              <Calendar className="oui:size-4" />
              <LocalText id={`${id}-value`} className="oui:truncate">
                {formatRange(value, placeholder ?? t.rangePlaceholder, locale)}
              </LocalText>
            </Button>
          }
          className="oui:max-w-[96vw] oui:p-0"
        >
          {content}
        </Popover>
      </>
    );
  },
);

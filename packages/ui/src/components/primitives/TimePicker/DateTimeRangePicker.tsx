import type { DateRange } from 'react-day-picker';

import { useMessages } from '@lib/i18n/context';
import { dateTimeRangeText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { validRange } from '@lib/utils/valid-date';
import { forwardRef, useMemo, type FocusEventHandler } from 'react';

import { DateRangePicker } from '../DatePicker';
import { TimePicker, type TimeValue } from './TimePicker';

export type DateTimeRangePickerProps = {
  /** Selected start/end date-time range (controlled). */
  value: DateRange;
  /** Called with the next range when either date or time changes. */
  onChange: (value: DateRange) => void;
  /** Placeholder text for the date inputs. */
  placeholder?: string;
  /** Label for the start date-time field. */
  startLabel?: string;
  /** Label for the end date-time field. */
  endLabel?: string;
  /** Extra classes for the picker container. */
  className?: string;
  disabled?: boolean;
  /** Id of the date button, for a label on the page. */
  id?: string;
  /** Marks the dates invalid. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Name of the dates for screen readers, when no label is visible. */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

function toTime(value?: Date): TimeValue {
  return { hours: value?.getHours() ?? 0, minutes: value?.getMinutes() ?? 0 };
}

function withTime(date: Date, time: TimeValue): Date {
  const next = new Date(date);
  next.setHours(time.hours, time.minutes, 0, 0);
  return next;
}

/** The ref and the field props go to the button of the dates. */
export const DateTimeRangePicker = forwardRef<HTMLButtonElement, DateTimeRangePickerProps>(
  function DateTimeRangePicker(
    {
      value: valueProp,
      onChange,
      placeholder,
      startLabel: startLabelProp,
      endLabel: endLabelProp,
      className,
      disabled,
      ...field
    },
    ref,
  ) {
    // Form libraries give nothing for a field without a default value.
    const value = validRange(valueProp ?? { from: undefined });
    const t = useMessages('dateTimeRange', dateTimeRangeText);
    const startLabel = startLabelProp ?? t.start;
    const endLabel = endLabelProp ?? t.end;
    const start = useMemo(() => toTime(value.from), [value.from]);
    const end = useMemo(() => toTime(value.to), [value.to]);

    return (
      <div className={cn('oui:space-y-2', className)}>
        <DateRangePicker
          ref={ref}
          {...field}
          {...(disabled !== undefined ? { disabled } : {})}
          value={value}
          onChange={(next) =>
            onChange({
              from: next.from ? withTime(next.from, start) : undefined,
              to: next.to ? withTime(next.to, end) : undefined,
            })
          }
          {...(placeholder ? { placeholder } : {})}
        />
        <div className="oui:grid oui:grid-cols-1 oui:gap-2 oui:sm:grid-cols-2">
          <TimePicker
            value={start}
            label={startLabel}
            disabled={disabled || !value.from}
            onChange={(next) => {
              if (!value.from) return;
              onChange({ from: withTime(value.from, next), to: value.to });
            }}
          />
          <TimePicker
            value={end}
            label={endLabel}
            disabled={disabled || !value.to}
            onChange={(next) => {
              if (!value.to) return;
              onChange({ from: value.from, to: withTime(value.to, next) });
            }}
          />
        </div>
      </div>
    );
  },
);

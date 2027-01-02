import { FormValue } from '@lib/FormValue';
import { useHydrated } from '@lib/useHydrated';
import { cn } from '@lib/utils/cn';
import { validDate } from '@lib/utils/valid-date';
import { format } from 'date-fns';
import { forwardRef, useMemo, type FocusEventHandler } from 'react';

import { DatePicker } from '../DatePicker';
import { TimePicker, type TimeValue } from './TimePicker';

export type DateTimePickerProps = {
  /** Selected date-time, or `undefined` when empty (controlled). */
  value: Date | undefined;
  /** Called with the newly selected date-time. */
  onChange: (value: Date | undefined) => void;
  /** Placeholder text when nothing is selected. */
  placeholder?: string;
  /** Field label shown above the date. */
  label?: string;
  /** Extra classes for the wrapper. */
  className?: string;
  /** Id of the date button, for a label on the page. */
  id?: string;
  /** Form field name. The form sends the local date and time, as `2026-01-31T09:30`. */
  name?: string;
  disabled?: boolean;
  /** Marks the date invalid. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Name of the date for screen readers, when no label is visible. */
  'aria-label'?: string;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

/** A date and a time as one value. The ref and the field props go to the button of the date. */
export const DateTimePicker = forwardRef<HTMLButtonElement, DateTimePickerProps>(
  function DateTimePicker(
    { value: valueProp, onChange, className, disabled, name, ...field },
    ref,
  ) {
    const value = validDate(valueProp);
    const isHydrated = useHydrated();
    const time = useMemo<TimeValue>(
      () => ({ hours: value?.getHours() ?? 0, minutes: value?.getMinutes() ?? 0 }),
      [value],
    );
    return (
      <div className={cn('oui:flex oui:flex-wrap oui:items-end oui:gap-2', className)}>
        <FormValue
          name={name}
          values={[value && format(value, "yyyy-MM-dd'T'HH:mm")]}
          disabled={disabled}
        />
        <DatePicker
          ref={ref}
          {...field}
          {...(disabled !== undefined ? { disabled } : {})}
          value={value}
          onChange={(date) => {
            if (!date) onChange(undefined);
            else {
              const next = new Date(date);
              next.setHours(time.hours, time.minutes, 0, 0);
              onChange(next);
            }
          }}
          className="oui:min-w-52 oui:flex-1"
        />
        <TimePicker
          // The name of its button has the time of the server until then.
          key={String(isHydrated)}
          value={time}
          onChange={(next) => {
            const date = value ? new Date(value) : new Date();
            date.setHours(next.hours, next.minutes, next.seconds ?? 0, 0);
            onChange(date);
          }}
          {...(disabled !== undefined ? { disabled } : {})}
        />
      </div>
    );
  },
);

import type { Locale } from 'date-fns';
import type { DateRange } from 'react-day-picker';

import { DayPicker } from '@lib/DayPicker';
import { useOfficina } from '@lib/i18n/context';
import 'react-day-picker/style.css';
import { cn } from '@lib/utils/cn';
import { validDate, validRange } from '@lib/utils/valid-date';

import { dayPickerClassNames } from './dayPickerStyles';

type SingleProps = {
  /** Single-date selection mode (default). */
  mode?: 'single';
  /** Selected date, or `undefined` when empty (controlled). */
  value: Date | undefined;
  /** Called with the newly selected date. */
  onChange: (date: Date | undefined) => void;
  /** Number of months rendered side by side. Defaults to `2`. */
  months?: number;
  /** Extra classes for the calendar container. */
  className?: string;
  /** date-fns locale for month names, weekdays and the first day of the week. */
  locale?: Locale;
};

type RangeProps = {
  /** Date-range selection mode. */
  mode: 'range';
  /** Selected start/end range, or `undefined` when empty (controlled). */
  value: DateRange | undefined;
  /** Called with the newly selected range. */
  onChange: (range: DateRange | undefined) => void;
  /** Number of months rendered side by side. Defaults to `2`. */
  months?: number;
  /** Extra classes for the calendar container. */
  className?: string;
  /** date-fns locale for month names, weekdays and the first day of the week. */
  locale?: Locale;
};

export type MultiViewCalendarProps = SingleProps | RangeProps;

/**
 * Inline calendar showing multiple months side by side. Unlike DatePicker this
 * renders directly in the page (no popover) — for range dashboards, booking
 * flows, and availability views.
 */
export function MultiViewCalendar(props: MultiViewCalendarProps) {
  const { dateLocale } = useOfficina();
  const locale = props.locale ?? dateLocale;
  const months = props.months ?? 2;
  return (
    <div
      className={cn(
        'oui:inline-block oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3',
        props.className,
      )}
    >
      {props.mode === 'range' ? (
        <DayPicker
          {...(locale ? { locale } : {})}
          mode="range"
          defaultMonth={validDate(props.value?.from)}
          selected={props.value && validRange(props.value)}
          onSelect={props.onChange}
          numberOfMonths={months}
          classNames={dayPickerClassNames}
        />
      ) : (
        <DayPicker
          {...(locale ? { locale } : {})}
          mode="single"
          defaultMonth={validDate(props.value)}
          selected={validDate(props.value)}
          onSelect={props.onChange}
          numberOfMonths={months}
          classNames={dayPickerClassNames}
        />
      )}
    </div>
  );
}

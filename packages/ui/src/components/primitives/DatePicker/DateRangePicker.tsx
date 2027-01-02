import type { Locale } from 'date-fns';
import type { DateRange } from 'react-day-picker';

import { DayPicker } from '@lib/DayPicker';
import { useMessages, useOfficina } from '@lib/i18n/context';
import { datePickerText } from '@lib/i18n/messages';
import { LocalText } from '@lib/LocalText';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { validRange } from '@lib/utils/valid-date';
import { format } from 'date-fns';
import { Calendar } from 'lucide-react';
import { useState } from 'react';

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
};

function formatRange(value: DateRange, placeholder?: string, locale?: Locale) {
  const opts = locale ? { locale } : undefined;
  if (!value.from) return placeholder ?? '';
  if (!value.to) return format(value.from, 'MMM d, yyyy', opts);
  return `${format(value.from, 'MMM d', opts)} - ${format(value.to, 'MMM d, yyyy', opts)}`;
}

export function DateRangePicker({
  value: valueProp,
  onChange,
  presets = [],
  minDate,
  maxDate,
  placeholder,
  locale: localeProp,
  className,
  inline = false,
}: DateRangePickerProps) {
  const value = validRange(valueProp);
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
              onClick={() => {
                onChange(preset.range);
                setOpen(false);
              }}
              className="oui:rounded-md oui:px-2 oui:py-1.5 oui:text-start oui:text-sm oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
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
        disabled={disabled}
        classNames={dayPickerClassNames}
        {...(locale ? { locale } : {})}
      />
    </div>
  );

  if (inline) {
    return <div className={cn('oui:w-full', className)}>{content}</div>;
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button
          variant="secondary"
          className={cn(
            'oui:w-full oui:justify-start oui:border-[var(--color-border-input)] oui:font-normal',
            className,
          )}
        >
          <Calendar className="oui:size-4" />
          <LocalText className="oui:truncate">
            {formatRange(value, placeholder ?? t.rangePlaceholder, locale)}
          </LocalText>
        </Button>
      }
      className="oui:max-w-[96vw] oui:p-0"
    >
      {content}
    </Popover>
  );
}

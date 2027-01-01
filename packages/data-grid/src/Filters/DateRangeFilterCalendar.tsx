import type { DateRange } from 'react-day-picker';

import { DayPicker, dayPickerClassNames, useOfficina } from '@officina/ui/internal';

export type DateRangeFilterCalendarProps = {
  value: DateRange;
  onChange: (value: DateRange) => void;
};

export function DateRangeFilterCalendar({ value, onChange }: DateRangeFilterCalendarProps) {
  const { dateLocale } = useOfficina();
  return (
    <div className="oui:w-full">
      <DayPicker
        mode="range"
        defaultMonth={value.from}
        resetOnSelect
        selected={value}
        onSelect={(range) => onChange(range ?? { from: undefined, to: undefined })}
        numberOfMonths={2}
        classNames={dayPickerClassNames}
        {...(dateLocale ? { locale: dateLocale } : {})}
      />
    </div>
  );
}

import type { DateRange } from 'react-day-picker';

import { validRange } from '@officina/ui/internal';
import { useOfficina } from '@officina/ui/internal';
import { lazy, Suspense } from 'react';

import { FilterPopover } from './FilterPopover';

const LazyDateRangeFilterCalendar = lazy(() =>
  import('./DateRangeFilterCalendar').then((module) => ({
    default: module.DateRangeFilterCalendar,
  })),
);

export type DateRangeFilterProps = {
  /** Filter label shown on the trigger. */
  label: string;
  /** Selected range ({ from, to }). */
  value: DateRange;
  /** Called with the new range. */
  onChange: (value: DateRange) => void;
  /** Render inline instead of inside a popover. */
  inline?: boolean;
  /** Called when the filter is cleared; omit to hide the clear control. */
  onClear?: () => void;
  /** Text on the button while no range is set. Defaults to `label`. */
  placeholder?: string;
};

export function DateRangeFilter({
  label,
  value: valueProp,
  onChange,
  inline = false,
  onClear,
  placeholder,
}: DateRangeFilterProps) {
  const value = validRange(valueProp);
  const { locale, dateLocale } = useOfficina();
  const dateFormatter = new Intl.DateTimeFormat(locale ?? dateLocale?.code, {
    day: 'numeric',
    month: 'short',
  });
  const text = value.from
    ? `${dateFormatter.format(value.from)} - ${value.to ? dateFormatter.format(value.to) : ''}`
    : (placeholder ?? label);
  const picker = (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="oui:h-80 oui:rounded-md oui:border oui:border-dashed oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)]"
        />
      }
    >
      <LazyDateRangeFilterCalendar value={value} onChange={onChange} />
    </Suspense>
  );

  if (inline) return picker;

  return (
    <FilterPopover label={text} activeCount={value.from ? 1 : 0} {...(onClear ? { onClear } : {})}>
      {picker}
    </FilterPopover>
  );
}

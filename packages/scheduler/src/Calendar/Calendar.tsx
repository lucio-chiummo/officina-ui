import type { Locale } from 'date-fns';

import { cn, useMessages, useOfficina, calendarText } from '@officina/ui/internal';
import {
  Calendar as BigCalendar,
  type CalendarProps as BigCalendarProps,
  type Event,
} from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { localizerFor } from '../localizer';

export type CalendarEvent = Event & { id?: string };
export type CalendarProps = Omit<BigCalendarProps<CalendarEvent>, 'localizer' | 'culture'> & {
  className?: string;
  /** date-fns locale for dates, weekdays and the first day of the week. Defaults to US English. */
  locale?: Locale;
};

export function Calendar({ className, style, locale, messages, ...props }: CalendarProps) {
  const t = useMessages('calendar', calendarText);
  const { dateLocale } = useOfficina();
  const { localizer, culture } = localizerFor(locale ?? dateLocale);
  return (
    <div
      className={cn(
        'officina-calendar oui:min-h-[520px] oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3',
        className,
      )}
      style={style}
    >
      <BigCalendar
        localizer={localizer}
        culture={culture}
        messages={{ ...t, ...messages }}
        style={{ minHeight: 500 }}
        {...props}
      />
    </div>
  );
}

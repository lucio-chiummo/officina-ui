import type { Locale } from 'date-fns';

import { cn, validDate, useMessages, useOfficina, calendarText } from '@officina/ui/internal';
import { useMemo } from 'react';
import {
  Calendar as BigCalendar,
  type CalendarProps as BigCalendarProps,
  type Event,
  type View,
} from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';

import { AgendaEventButton, CalendarFrame, onEventKeyDown, useEventWrapper } from '../keyboard';
import { localizerFor } from '../localizer';

export type CalendarEvent = Event & { id?: string };
export type CalendarProps = Omit<BigCalendarProps<CalendarEvent>, 'localizer' | 'culture'> & {
  className?: string;
  /** date-fns locale for dates, weekdays and the first day of the week. Defaults to US English. */
  locale?: Locale;
};

export function Calendar({
  className,
  style,
  locale,
  messages,
  components,
  onKeyPressEvent,
  ...props
}: CalendarProps) {
  const t = useMessages('calendar', calendarText);
  const { dateLocale } = useOfficina();
  const { localizer, culture } = localizerFor(locale ?? dateLocale);
  const { views, defaultView = 'month' } = props;
  const names = (
    Array.isArray(views)
      ? views
      : Object.entries(views ?? {}).flatMap(([name, shown]) => (shown ? [name] : []))
  ) as View[];
  const isClickable = props.onSelectEvent !== undefined;
  const eventWrapper = useEventWrapper(components);
  const allComponents = useMemo(
    () => ({
      ...components,
      eventWrapper,
      ...(isClickable && !components?.event
        ? { agenda: { event: AgendaEventButton, ...components?.agenda } }
        : {}),
    }),
    [components, eventWrapper, isClickable],
  );
  return (
    <CalendarFrame
      locale={locale ?? dateLocale}
      className={cn(
        'officina-calendar oui:min-h-[520px] oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3',
        className,
      )}
      style={style}
    >
      {(isRtl) => (
        <BigCalendar
          localizer={localizer}
          culture={culture}
          messages={{ ...t, ...messages }}
          style={{ minHeight: 500 }}
          rtl={isRtl}
          {...props}
          {...(props.defaultDate
            ? { defaultDate: validDate(new Date(props.defaultDate)) ?? new Date() }
            : {})}
          // react-big-calendar crashes on a view that is not in `views`, such as its default one.
          defaultView={names.includes(defaultView) ? defaultView : (names[0] ?? defaultView)}
          components={allComponents}
          onKeyPressEvent={(event, e) => {
            onKeyPressEvent?.(event, e);
            onEventKeyDown(event, e);
          }}
        />
      )}
    </CalendarFrame>
  );
}

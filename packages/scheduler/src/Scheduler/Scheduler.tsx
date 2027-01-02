import type { Locale } from 'date-fns';

import { validDate } from '@officina/ui/internal';
import { cn, interopDefault, useMessages, useOfficina, calendarText } from '@officina/ui/internal';
import { format } from 'date-fns';
import { useCallback, useMemo, useState } from 'react';
import {
  Calendar as BigCalendar,
  type CalendarProps as BigCalendarProps,
  type Event,
  type Messages,
  type View,
} from 'react-big-calendar';
import withDragAndDropModule, {
  type EventInteractionArgs,
} from 'react-big-calendar/lib/addons/dragAndDrop';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

import { endOfMoved, LONG_PRESS, useDragging } from '../drag';
import {
  AgendaEventButton,
  CalendarFrame,
  onEventKeyDown,
  type Slot,
  SlotWrapper,
  useEventWrapper,
} from '../keyboard';
import { localizerFor } from '../localizer';

/** How long an all-day event is once it is dropped on a time. */
const HOUR = 3_600_000;

const withDragAndDrop = interopDefault(withDragAndDropModule);

export type SchedulerEvent = Event & {
  id: string;
  /** Token-driven color accent for the event chip. */
  color?: string;
  resourceId?: string;
};

export type SchedulerResource = {
  id: string;
  title: string;
};

export type SchedulerProps = {
  /** Events to render on the calendar (controlled). */
  events: SchedulerEvent[];
  /** Called with the next events array after a drag, resize, or edit. */
  onEventsChange: (events: SchedulerEvent[]) => void;
  /** Resource lanes (people, rooms, machines) — enables resource view columns. */
  resources?: SchedulerResource[];
  /**
   * Called when the user clicks or drags over empty slots, or presses Enter on one, to create an
   * event.
   */
  onSlotSelect?: (slot: { start: Date; end: Date; resourceId?: string }) => void;
  /**
   * Called when an event is clicked, or Enter or Space is pressed on it. Open a form with its times
   * here: it is the only way to move an event without dragging.
   */
  onEventClick?: (event: SchedulerEvent) => void;
  /** Calendar view shown on first render. Defaults to the week, or to the first of `views` without it. */
  defaultView?: View;
  /** Views the user can switch between. */
  views?: View[];
  /** Date the calendar opens on. */
  defaultDate?: Date;
  /** Disable drag/resize editing. */
  readOnly?: boolean;
  /** Minimum height of the calendar viewport in px. */
  minHeight?: number;
  /** Extra classes for the calendar container. */
  className?: string;
  /** date-fns locale for dates, weekdays and the first day of the week. Defaults to US English. */
  locale?: Locale;
  /** Toolbar and view labels, such as `{ today: 'Heute', next: 'Weiter' }`. */
  messages?: Messages;
};

/**
 * Adds the keyboard to the event wrapper of the drag-and-drop addon. Passing our wrapper to the addon
 * does not work: it combines the two into a new component on every render.
 */
function KeyboardCalendar({
  components,
  ...props
}: BigCalendarProps<SchedulerEvent, SchedulerResource>) {
  const eventWrapper = useEventWrapper(components);
  return <BigCalendar {...props} components={{ ...components, eventWrapper }} />;
}

const DnDCalendar = withDragAndDrop<SchedulerEvent, SchedulerResource>(KeyboardCalendar);

/**
 * Full event scheduler: day/week/month/agenda views, drag to move, drag edges
 * to resize, slot selection to create, optional resource lanes. Controlled —
 * pass events and apply changes in onEventsChange.
 */
export function Scheduler({
  events,
  onEventsChange,
  resources,
  onSlotSelect,
  onEventClick,
  defaultView = 'week',
  views = ['day', 'week', 'month', 'agenda'],
  defaultDate,
  readOnly = false,
  minHeight = 560,
  className,
  locale,
  messages,
}: SchedulerProps) {
  const t = useMessages('calendar', calendarText);
  const { dateLocale } = useOfficina();
  const { localizer, culture } = localizerFor(locale ?? dateLocale);
  const dragging = useDragging(localizer);
  const [chosenView, setView] = useState<View>(defaultView);
  // react-big-calendar crashes on a view that is not in `views`, such as the default one.
  const view = views.includes(chosenView) ? chosenView : (views[0] ?? chosenView);
  const [date, setDate] = useState<Date>(validDate(defaultDate) ?? new Date());

  const change = useCallback(
    (
      { event, start, end, resourceId }: EventInteractionArgs<SchedulerEvent>,
      more: (existing: SchedulerEvent) => Partial<SchedulerEvent> = () => ({}),
    ) => {
      onEventsChange(
        events.map((existing) =>
          existing.id === event.id
            ? {
                ...existing,
                start: new Date(start),
                end: new Date(end),
                ...(resourceId != null ? { resourceId: String(resourceId) } : {}),
                ...more(existing),
              }
            : existing,
        ),
      );
    },
    [events, onEventsChange],
  );

  const move = (args: EventInteractionArgs<SchedulerEvent>) =>
    change(args, ({ allDay, start, end }) => {
      const moved = { end: endOfMoved({ start, end }, new Date(args.end)) };
      // The month view has one place for both kinds of events.
      if (view === 'month') return moved;
      if (allDay && !args.isAllDay) {
        const from = new Date(args.start).getTime();
        return { allDay: false, end: new Date(from + HOUR) };
      }
      // Events of several days are at the top too, and keep their times there.
      const isShort = start && end && start.toDateString() === end.toDateString();
      return args.isAllDay && !allDay && isShort ? { ...moved, allDay: true } : moved;
    });

  const eventPropGetter = useCallback((event: SchedulerEvent) => {
    if (!event.color) return {};
    return {
      style: {
        backgroundColor: event.color,
        borderColor: event.color,
      },
    };
  }, []);

  const isClickable = onEventClick !== undefined;
  const resourceProps = useMemo(() => {
    if (!resources || resources.length === 0) return {};
    return {
      resources,
      resourceIdAccessor: (r: SchedulerResource) => r.id,
      resourceTitleAccessor: (r: SchedulerResource) => r.title,
    };
  }, [resources]);

  const components = useMemo(
    () => ({
      timeSlotWrapper: SlotWrapper,
      dateCellWrapper: SlotWrapper,
      ...(isClickable ? { agenda: { event: AgendaEventButton } } : {}),
    }),
    [isClickable],
  );

  const slotLabel = ({ start, isDay, resourceId }: Slot) => {
    const shownLocale = locale ?? dateLocale;
    const when = format(
      start,
      isDay ? 'PPPP' : 'PPPPp',
      shownLocale ? { locale: shownLocale } : undefined,
    );
    const resource = resources?.find(({ id }) => id === resourceId);
    return t.selectSlot(resource ? `${when}, ${resource.title}` : when);
  };

  return (
    <CalendarFrame
      slotKeys={
        onSlotSelect && !readOnly
          ? {
              label: slotLabel,
              isFree: (slot) =>
                !events.some(
                  ({ start, end, resourceId }) =>
                    start &&
                    end &&
                    start < slot.end &&
                    end > slot.start &&
                    (slot.resourceId === undefined || resourceId === slot.resourceId),
                ),
              onSelect: ({ start, end, resourceId }) =>
                onSlotSelect({ start, end, ...(resourceId !== undefined && { resourceId }) }),
            }
          : undefined
      }
      locale={locale ?? dateLocale}
      className={cn(
        'officina-calendar oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3',
        className,
      )}
      style={{ minHeight }}
      {...(readOnly ? {} : dragging.frameProps)}
    >
      {(isRtl) => (
        <DnDCalendar
          localizer={dragging.localizer}
          rtl={isRtl}
          longPressThreshold={LONG_PRESS}
          culture={culture}
          messages={{ ...t, ...messages }}
          events={events}
          view={view}
          onView={setView}
          date={date}
          onNavigate={setDate}
          views={views}
          selectable={!readOnly && Boolean(onSlotSelect)}
          resizable={!readOnly}
          draggableAccessor={() => !readOnly}
          onDragStart={dragging.onDragStart}
          onEventDrop={move}
          onEventResize={(args) => change(args)}
          onSelectSlot={
            onSlotSelect
              ? (slot) => {
                  onSlotSelect({
                    start: new Date(slot.start),
                    end: new Date(slot.end),
                    ...(slot.resourceId != null ? { resourceId: String(slot.resourceId) } : {}),
                  });
                }
              : undefined
          }
          onSelectEvent={onEventClick}
          onKeyPressEvent={onEventKeyDown}
          components={components}
          eventPropGetter={eventPropGetter}
          popup
          style={{ minHeight: minHeight - 24 }}
          {...resourceProps}
        />
      )}
    </CalendarFrame>
  );
}

import type { Locale } from 'date-fns';

import { useHydrated } from '@officina/ui/internal';
import { format } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import {
  cloneElement,
  createContext,
  isValidElement,
  type ComponentType,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';

import { useIsRtl } from './drag';

/** What react-big-calendar leaves out for the keyboard, shared by Calendar and Scheduler. */

const CalendarLocale = createContext<Locale>(enUS);

/** Adds attributes to the event's own element, which other wrappers may surround. */
function withAttributes(
  element: ReactElement<{ children?: ReactNode }>,
  attributes: HTMLAttributes<HTMLElement>,
): ReactElement {
  if (typeof element.type === 'string') return cloneElement(element, attributes);
  const { children } = element.props;
  return isValidElement<{ children?: ReactNode }>(children)
    ? cloneElement(element, undefined, withAttributes(children, attributes))
    : element;
}

type EventWrapperProps = {
  children?: ReactNode;
  event: { start?: Date; end?: Date; title?: ReactNode; allDay?: boolean };
  accessors?: unknown;
  /** `time` in the day and week grid, or else `date`. */
  type?: string;
  /** Only in the popup of hidden events. */
  draggable?: boolean;
};

/** Makes events buttons in every view (only the day and week views do), and adds their date. */
export function KeyboardEventWrapper({
  children,
  event,
  accessors: given,
  type,
  draggable,
}: EventWrapperProps) {
  const locale = useContext(CalendarLocale);
  if (!isValidElement<{ children?: ReactNode }>(children)) return children;
  // react-big-calendar's own, which know the `titleAccessor` and the like of the calendar.
  const accessors = given as
    | Record<'start' | 'title' | 'allDay', (event: object) => unknown>
    | undefined;
  const title = accessors ? accessors.title(event) : event.title;
  const start = accessors ? accessors.start(event) : event.start;
  const allDay = accessors ? accessors.allDay(event) : event.allDay;
  const isDated = start instanceof Date && !Number.isNaN(start.getTime());
  const button = withAttributes(children, {
    role: 'button',
    tabIndex: 0,
    ...(typeof title === 'string' && isDated
      ? { 'aria-label': `${title}, ${format(start, allDay ? 'PPP' : 'PPp', { locale })}` }
      : {}),
  });
  // Its parent is a table row for assistive technology, which may only hold cells.
  return type === 'date' && !draggable ? <div role="cell">{button}</div> : button;
}

/**
 * KeyboardEventWrapper around another wrapper. It stays the same component as long as that one does:
 * a new one would replace the event's element, and a click that started on the old one is lost.
 */
export function useEventWrapper<Props extends object>(
  components: { eventWrapper?: ComponentType<Props> | undefined } | undefined,
): ComponentType<Props> {
  const Inner = components?.eventWrapper;
  return useMemo(() => {
    const Outer = KeyboardEventWrapper as unknown as ComponentType<Props>;
    if (!Inner) return Outer;
    return function EventWrapper(props: Props) {
      return (
        <Outer {...props}>
          <Inner {...props} />
        </Outer>
      );
    };
  }, [Inner]);
}

/** Enter and Space click the event. */
export function onEventKeyDown(_event: unknown, e: SyntheticEvent<HTMLElement>) {
  const { key } = e as KeyboardEvent<HTMLElement>;
  if (e.defaultPrevented || e.target !== e.currentTarget || (key !== 'Enter' && key !== ' '))
    return;
  e.preventDefault();
  e.currentTarget.click();
}

/** An event in the agenda view, whose table cell takes the click. */
export function AgendaEventButton({ title }: { title: ReactNode }) {
  return (
    <button
      type="button"
      className="oui:cursor-pointer oui:text-start oui:focus-visible:outline-2 oui:focus-visible:outline-offset-2 oui:focus-visible:outline-[var(--color-accent)]"
    >
      {title}
    </button>
  );
}

const popup = () => document.querySelector<HTMLElement>('.rbc-overlay');
const popupEvents = () => [...(popup()?.querySelectorAll<HTMLElement>('[role="button"]') ?? [])];

let opener: HTMLElement | null = null;

/** react-big-calendar closes the popup of hidden events on a click outside, and in no other way. */
function closePopup() {
  document.dispatchEvent(new window.MouseEvent('mousedown', { clientX: -1, clientY: -1 }));
  if (opener?.isConnected) opener.focus();
  opener = null;
}

/** Moves focus into the popup of hidden events. It opens in the page body a moment after the click. */
function enterPopup(button: HTMLElement, framesLeft = 10) {
  const element = popup();
  const [first] = popupEvents();
  if (!element || !first) {
    if (framesLeft > 0) requestAnimationFrame(() => enterPopup(button, framesLeft - 1));
    return;
  }
  opener = button;
  // Outside the calendar's element, so it needs the class for the design tokens.
  element.classList.add('officina-calendar');
  element.setAttribute('role', 'dialog');
  element.setAttribute(
    'aria-label',
    element.querySelector('.rbc-overlay-header')?.textContent ?? '',
  );
  first.focus();
}

const popupHandlers = {
  // In the capture phase, because react-big-calendar stops the click at the button.
  onClickCapture: (event: MouseEvent<HTMLElement>) => {
    const button = (event.target as Element).closest<HTMLElement>('.rbc-show-more');
    if (button) enterPopup(button);
  },
  // Events in the popup arrive here too: React passes them up through portals.
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
    if (!popup()?.contains(event.target as Node)) return;
    const items = popupEvents();
    const leaves =
      event.key === 'Tab' && event.target === (event.shiftKey ? items[0] : items.at(-1));
    if (event.key !== 'Escape' && !leaves) return;
    event.preventDefault();
    event.stopPropagation();
    closePopup();
  },
};

/** Marks an empty slot with its time, so that the keys below can find it. */
export function SlotWrapper({
  children,
  value,
  resource,
}: {
  children?: ReactNode;
  value?: Date;
  resource?: string | number | null;
}) {
  if (!isValidElement<{ children?: ReactNode }>(children) || !value) return children;
  return withAttributes(children, {
    'data-time': value.getTime(),
    'data-resource': resource ?? undefined,
  } as HTMLAttributes<HTMLElement>);
}

export type Slot = { start: Date; end: Date; isDay: boolean; resourceId?: string };
export type SlotKeys = {
  label: (slot: Slot) => string;
  onSelect: (slot: Slot) => void;
  isFree: (slot: Slot) => boolean;
};

const MINUTE = 60_000;
/** The default `step` of react-big-calendar. */
const STEP = 30 * MINUTE;
// Not the hours at the side, nor the row for events that last all day.
const SLOTS = '.rbc-day-slot [data-time], .rbc-month-view .rbc-day-bg[data-time]';

const slotsIn = (frame: Element) => [...frame.querySelectorAll<HTMLElement>(SLOTS)];

function slotOf(element: HTMLElement): Slot {
  const start = new Date(Number(element.dataset['time']));
  const isDay = element.classList.contains('rbc-day-bg');
  const end = new Date(start.getTime() + STEP);
  if (isDay) end.setTime(new Date(start).setDate(start.getDate() + 1));
  const resourceId = element.dataset['resource'];
  return { start, end, isDay, ...(resourceId !== undefined && { resourceId }) };
}

/** The slot on the same day at the same time, or else on the nearest day. */
function nearest(
  slots: HTMLElement[],
  wanted: Date,
  isFree: (slot: Slot) => boolean = () => true,
): HTMLElement | undefined {
  const minutes = (date: Date) => date.getHours() * 60 + date.getMinutes();
  const distance = (element: HTMLElement) => {
    const slot = slotOf(element);
    const { start } = slot;
    const days = Math.round(
      Math.abs(new Date(start).setHours(0, 0, 0, 0) - new Date(wanted).setHours(0, 0, 0, 0)) /
        (24 * 60 * MINUTE),
    );
    // A slot with an event is worse than any other on its day, but better than another day.
    const taken = isFree(slot) ? 0 : 24 * 60 - 1;
    return days * 24 * 60 + taken + Math.abs(minutes(start) - minutes(wanted));
  };
  let best: HTMLElement | undefined;
  let bestDistance = Infinity;
  for (const slot of slots) {
    const d = distance(slot);
    if (d < bestDistance) [best, bestDistance] = [slot, d];
  }
  return best;
}

/** The slot that a key leads to. */
function neighbour(frame: Element, from: HTMLElement, key: string): HTMLElement | undefined {
  const isRtl = getComputedStyle(from).direction === 'rtl';
  const sideways = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1 }[key];
  const upOrDown = { ArrowUp: -1, ArrowDown: 1 }[key];
  const column = from.closest('.rbc-day-slot');
  if (!column) {
    const days = slotsIn(frame);
    const index = days.indexOf(from);
    return days[index + (sideways ?? (upOrDown ?? 0) * 7)];
  }
  const slots = slotsIn(column);
  const index = slots.indexOf(from);
  if (key === 'Home') return slots[0];
  if (key === 'End') return slots.at(-1);
  if (upOrDown) return slots[index + upOrDown];
  const columns = [...frame.querySelectorAll('.rbc-day-slot')].filter((c) => slotsIn(c).length > 0);
  const next = columns[columns.indexOf(column) + (sideways ?? 0)];
  return next && slotsIn(next)[index];
}

/**
 * Arrow keys through the empty slots. Only one of them is a tab stop and a button: a week has 336,
 * which nobody wants to go through. react-big-calendar draws them, and React does not know of
 * these attributes, so they stay when it draws them again.
 */
function useSlotKeys(keys: SlotKeys | undefined) {
  const frame = useRef<HTMLDivElement>(null);
  /** The time that the user went to. */
  const wanted = useRef<Date | null>(null);

  function setCurrent(next: HTMLElement | undefined) {
    for (const old of frame.current?.querySelectorAll('[data-time][tabindex]') ?? []) {
      if (old === next) continue;
      for (const name of ['tabindex', 'role', 'aria-label']) old.removeAttribute(name);
    }
    if (!next || !keys) return;
    const label = keys.label(slotOf(next));
    if (next.getAttribute('aria-label') !== label) next.setAttribute('aria-label', label);
    if (next.hasAttribute('tabindex')) return;
    next.setAttribute('role', 'button');
    next.setAttribute('tabindex', '0');
  }

  // Another view or week has other slots. The month view also draws its days a second time, after
  // it has measured them, and when the window changes its size.
  useEffect(() => {
    const element = frame.current;
    if (!element) return undefined;
    const update = () => {
      if (!keys) return setCurrent(undefined);
      const slots = slotsIn(element);
      const focused = slots.find((slot) => slot === document.activeElement);
      const morning = new Date(new Date().setHours(9, 0, 0, 0));
      setCurrent(
        focused ??
          (wanted.current ? nearest(slots, wanted.current) : nearest(slots, morning, keys.isFree)),
      );
    };
    update();
    if (!keys) return undefined;
    const observer = new MutationObserver(update);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  });

  function goTo(slot: HTMLElement) {
    const { start, isDay } = slotOf(slot);
    // A day in the month view has no time: the week view goes back to the one before.
    if (isDay) start.setHours(wanted.current?.getHours() ?? 9, wanted.current?.getMinutes() ?? 0);
    wanted.current = start;
    setCurrent(slot);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const slot = event.target as HTMLElement;
    if (!keys || !frame.current || !slot.matches('[data-time][tabindex]')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      goTo(slot);
      keys.onSelect(slotOf(slot));
      return;
    }
    if (!/^(Arrow|Home$|End$)/.test(event.key)) return;
    event.preventDefault();
    const next = neighbour(frame.current, slot, event.key);
    if (!next) return;
    goTo(next);
    next.focus();
  }

  return { frame, onKeyDown };
}

/** The frame around a calendar. */
export function CalendarFrame({
  locale = enUS,
  slotKeys,
  children,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onClickCapture' | 'onKeyDown'> & {
  /** The calendar. It must know the direction of the text, or a click goes to the day opposite. */
  children: (isRtl: boolean) => ReactNode;
  locale?: Locale | undefined;
  /** Lets people choose an empty slot with the keyboard. */
  slotKeys?: SlotKeys | undefined;
}) {
  const { frame, onKeyDown } = useSlotKeys(slotKeys);
  // The server does not know what day or hour it is for the reader, and the grid depends on both.
  const isHydrated = useHydrated();
  const isRtl = useIsRtl(frame);
  return (
    <CalendarLocale.Provider value={locale}>
      <div
        ref={frame}
        role="presentation"
        onClickCapture={popupHandlers.onClickCapture}
        onKeyDown={(event) => {
          popupHandlers.onKeyDown(event);
          onKeyDown(event);
        }}
        {...props}
      >
        {isHydrated ? children(isRtl) : null}
      </div>
    </CalendarLocale.Provider>
  );
}

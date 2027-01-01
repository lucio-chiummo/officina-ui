import type { Locale } from 'date-fns';

import { format } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import {
  cloneElement,
  createContext,
  isValidElement,
  type ComponentType,
  useContext,
  useMemo,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';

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

/** The frame around a calendar. */
export function CalendarFrame({
  locale = enUS,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, 'onClickCapture' | 'onKeyDown'> & {
  locale?: Locale | undefined;
}) {
  return (
    <CalendarLocale.Provider value={locale}>
      <div role="presentation" {...popupHandlers} {...props} />
    </CalendarLocale.Provider>
  );
}

import type { DateLocalizer } from 'react-big-calendar';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
  type TouchEvent,
} from 'react';

/** What react-big-calendar leaves out for dragging events. */

/** How long a finger must stay on an event or slot, in milliseconds, before it drags. */
export const LONG_PRESS = 250;

// React warns about layout effects on the server.
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Whether the text around an element runs from right to left. */
export function useIsRtl(ref: RefObject<HTMLElement | null>): boolean {
  const [isRtl, setIsRtl] = useState(false);
  useClientLayoutEffect(() => {
    if (!ref.current) return;
    // The attribute first: styles are not computed everywhere, as in jsdom.
    const dir = ref.current.closest('[dir="ltr" i], [dir="rtl" i]')?.getAttribute('dir');
    setIsRtl((dir ?? getComputedStyle(ref.current).direction).toLowerCase() === 'rtl');
  });
  return isRtl;
}

/** Calendar days from one date to another, which can have 23 or 25 hours. */
const daysBetween = (from: Date, to: Date) =>
  Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86_400_000,
  );

/** The day under the pointer, in the rows that show events from day to day. */
function dayAt(target: Element, x: number): Date | undefined {
  const row = target.closest('.rbc-event') && target.closest('.rbc-month-row, .rbc-allday-cell');
  for (const day of row?.querySelectorAll<HTMLElement>('.rbc-day-bg[data-time]') ?? []) {
    const { left, right } = day.getBoundingClientRect();
    if (x >= left && x < right) return new Date(Number(day.dataset['time']));
  }
  return undefined;
}

/**
 * The end of a moved event, so that it lasts as long on the clock as before. react-big-calendar adds
 * the hours that went by: two days with the change from summer time between them, which are 49, would
 * end at 1:00 on a third day.
 */
export function endOfMoved(
  event: { start?: Date | undefined; end?: Date | undefined },
  movedEnd: Date,
): Date {
  const end = new Date(movedEnd);
  if (event.start instanceof Date && event.end instanceof Date) {
    const change = event.end.getTimezoneOffset() - event.start.getTimezoneOffset();
    if (change) end.setMinutes(end.getMinutes() - change);
  }
  return end;
}

/**
 * Passes on what a finger does after its element went away: the day and week views draw an event anew
 * when it starts to move, and the browser sends the rest of the touch to the old element only.
 */
function followTouch(target: Element) {
  const ended = new AbortController();
  const passOn = (event: globalThis.TouchEvent) => {
    if (event.type !== 'touchmove') ended.abort();
    const touch = event.changedTouches[0];
    if (target.isConnected || !touch) return;
    if (event.cancelable) event.preventDefault();
    const { type, touches, changedTouches } = event;
    const under = document.elementFromPoint(touch.clientX, touch.clientY) ?? document.body;
    under.dispatchEvent(
      new window.TouchEvent(type, {
        bubbles: true,
        cancelable: true,
        touches: Array.from(touches),
        changedTouches: Array.from(changedTouches),
      }),
    );
  };
  for (const type of ['touchmove', 'touchend', 'touchcancel'] as const) {
    (target as HTMLElement).addEventListener(type, passOn, {
      passive: false,
      signal: ended.signal,
    });
  }
}

/**
 * Keeps the day that was grabbed under the pointer, where react-big-calendar puts the first day of the
 * event, and lets a finger drag: the addon waits for a mouse button, which a touch does not have.
 */
export function useDragging(localizer: DateLocalizer) {
  /** The day under the pointer when it went down. */
  const day = useRef<Date | undefined>(undefined);
  const grabbed = useRef<{ start: Date; days: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touchStart = useRef<Event | null>(null);

  const dragLocalizer = useMemo(() => {
    const merge = (date: Date, time: Date) => {
      const moved = new Date(date);
      // The calendar also merges other times while it draws itself.
      if (grabbed.current?.start === time) moved.setDate(moved.getDate() - grabbed.current.days);
      return localizer.merge(moved, time);
    };
    // With its own properties, which react-big-calendar copies.
    return Object.assign(
      Object.create(Object.getPrototypeOf(localizer) as object) as DateLocalizer,
      localizer,
      { merge },
    );
  }, [localizer]);

  const cancelTouch = () => clearTimeout(timer.current);
  useEffect(() => cancelTouch, []);

  return {
    localizer: dragLocalizer,
    onDragStart: ({ event, action }: { event: { start?: Date }; action: string }) => {
      const { start } = event;
      grabbed.current =
        action === 'move' && start instanceof Date && day.current
          ? { start, days: daysBetween(start, day.current) }
          : null;
    },
    frameProps: {
      onMouseDownCapture: (event: MouseEvent<HTMLElement>) => {
        day.current = dayAt(event.target as Element, event.clientX);
      },
      onMouseDown: ({ nativeEvent }: MouseEvent<HTMLElement>) => {
        // Only for the addon: react-big-calendar follows the finger by itself.
        if (nativeEvent === touchStart.current) nativeEvent.stopImmediatePropagation();
      },
      onTouchStart: (event: TouchEvent<HTMLElement>) => {
        cancelTouch();
        const target = event.target as Element;
        const touch = event.touches[0];
        if (!touch || event.touches.length > 1 || !target.closest('.rbc-event')) return;
        const { clientX, clientY } = touch;
        // Just before react-big-calendar, which starts to wait after this.
        timer.current = setTimeout(() => {
          touchStart.current = new window.MouseEvent('mousedown', {
            bubbles: true,
            clientX,
            clientY,
          });
          target.dispatchEvent(touchStart.current);
          followTouch(target);
        }, LONG_PRESS);
      },
      onTouchMove: cancelTouch,
      onTouchEnd: cancelTouch,
      onTouchCancel: cancelTouch,
    },
  };
}

import { useDirection } from '@lib/useDirection';
import { useHydrated } from '@lib/useHydrated';
import { useRef } from 'react';
import { DayPicker as ReactDayPicker, type DayPickerProps } from 'react-day-picker';

/** React DayPicker, told the text direction: its arrows and arrow keys depend on it. */
export function DayPicker(props: DayPickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const direction = useDirection(ref);
  // Starts again once hydrated: the server has marked its own day as today.
  const isHydrated = useHydrated();
  return (
    <div ref={ref}>
      <ReactDayPicker key={String(isHydrated)} dir={direction} {...props} />
    </div>
  );
}

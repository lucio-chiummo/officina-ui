import { useDirection } from '@lib/useDirection';
import { useRef } from 'react';
import { DayPicker as ReactDayPicker, type DayPickerProps } from 'react-day-picker';

/** React DayPicker, told the text direction: its arrows and arrow keys depend on it. */
export function DayPicker(props: DayPickerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const direction = useDirection(ref);
  return (
    <div ref={ref}>
      <ReactDayPicker dir={direction} {...props} />
    </div>
  );
}

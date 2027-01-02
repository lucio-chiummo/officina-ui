import { useOfficina } from '@lib/i18n/context';
import { LocalText } from '@lib/LocalText';
import { cn } from '@lib/utils/cn';
import { animate, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';

export type AnimatedNumberProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  value: number;
  /** Format the displayed number. Defaults to locale integer formatting. */
  format?: (value: number) => string;
  /** Animation duration in seconds. */
  duration?: number;
};

/**
 * Count-up number that animates from its previous value to the next. Snaps
 * instantly when the user prefers reduced motion. Drives premium stat displays.
 */
export function AnimatedNumber({
  value,
  format: formatProp,
  duration = 0.8,
  className,
  ...props
}: AnimatedNumberProps) {
  const { locale } = useOfficina();
  const format = formatProp ?? ((n: number) => Math.round(n).toLocaleString(locale));
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      previous.current = value;
      return;
    }
    const controls = animate(previous.current, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => {
        // Where the next animation starts when the value changes before this one ends.
        previous.current = latest;
        setDisplay(latest);
      },
    });
    return () => controls.stop();
  }, [value, duration, reduceMotion]);

  return (
    <span {...props} className={cn('oui:tabular-nums', className)} role="status">
      {/* Only the value itself is announced, not every step on the way to it. */}
      <LocalText aria-hidden="true">{format(display)}</LocalText>
      <LocalText className="oui:sr-only">{format(value)}</LocalText>
    </span>
  );
}

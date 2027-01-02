import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';

export type AnimatedListProps<T> = {
  /** Items to render; add/remove drives enter/exit animations. */
  items: T[];
  /** Returns a stable key per item so motion can track add/remove/reorder. */
  getKey: (item: T, index: number) => string | number;
  /** Renders a single item. */
  renderItem: (item: T, index: number) => ReactNode;
  /** Extra classes for the list container. */
  className?: string;
  /** Extra classes applied to each item wrapper. */
  itemClassName?: string;
  /** Delay in seconds between items that are added together, for a cascading reveal. */
  stagger?: number;
};

/**
 * List that animates items in and out as the array changes — premium feel for
 * notifications, activity feeds, and search results. Honors reduced motion and
 * relies on the app-level `MotionConfig reducedMotion="user"`.
 */
export function AnimatedList<T>({
  items,
  getKey,
  renderItem,
  className,
  itemClassName,
  stagger = 0.04,
}: AnimatedListProps<T>) {
  const reduceMotion = useReducedMotion();
  const keys = items.map(getKey);
  const shown = useRef(new Set<string | number>());
  useEffect(() => {
    shown.current = new Set(keys);
  });
  // Only new items wait, for the ones added with them. By position in the whole list, one item
  // at the end of a long list would take seconds to come, and to go.
  const added = keys.filter((key) => !shown.current.has(key));

  return (
    <ul className={cn('oui:flex oui:flex-col oui:gap-2', className)}>
      <AnimatePresence initial={false}>
        {items.map((item, index) => (
          <motion.li
            key={keys[index]}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: {
                duration: 0.22,
                delay: reduceMotion ? 0 : Math.max(added.indexOf(keys[index]!), 0) * stagger,
                ease: [0.2, 0, 0, 1],
              },
            }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className={cn('oui:min-w-0', itemClassName)}
          >
            {renderItem(item, index)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

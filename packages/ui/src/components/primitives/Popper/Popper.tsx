import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useFloating,
  type Placement,
} from '@floating-ui/react';
import { cn } from '@lib/utils/cn';
import { useEffect, type ReactNode } from 'react';

import { fitWindow, portalRoot } from '../_internal/floating';

export type PopperProps = {
  /** Element to position the floating content against. */
  anchor: HTMLElement | null;
  /** Floating content. */
  children: ReactNode;
  className?: string;
  /** Whether the floating content is rendered. */
  open: boolean;
  /** Preferred placement relative to the anchor. */
  placement?: Placement;
};

export function Popper({
  anchor,
  children,
  className,
  open,
  placement = 'bottom-start',
}: PopperProps) {
  const { refs, floatingStyles } = useFloating({
    middleware: [offset(8), flip(), shift({ padding: 8 }), fitWindow],
    open,
    placement,
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    refs.setReference(anchor);
  }, [anchor, refs]);

  if (!open || !anchor) return null;

  return (
    <FloatingPortal {...portalRoot(anchor)}>
      <div
        ref={refs.setFloating}
        style={floatingStyles}
        className={cn(
          'oui:z-[9998] oui:max-w-[calc(100vw-1rem)] oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-lg)]',
          className,
        )}
      >
        {children}
      </div>
    </FloatingPortal>
  );
}

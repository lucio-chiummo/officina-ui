import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { useEscape } from '@lib/useEscape';
import { cloneElement, useId, useState, type ReactElement, type ReactNode } from 'react';

import {
  composeRefs,
  fitWindow,
  getElementRef,
  portalRoot,
  toPlacement,
} from '../_internal/floating';

export type HoverCardProps = {
  /** Element that reveals the card on hover/focus. */
  trigger: ReactElement;
  /** Card content shown on hover. May hold links and buttons: Tab moves from the trigger to them. */
  children: ReactNode;
  /** Side of the trigger to position the card. */
  side?: 'top' | 'right' | 'bottom' | 'left';
};

export function HoverCard({ trigger, children, side = 'bottom' }: HoverCardProps) {
  const [open, setOpen] = useState(false);
  const generatedId = useId();
  const triggerProps = trigger.props as Record<string, unknown> & { id?: string };
  const triggerId = triggerProps.id ?? generatedId;
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: toPlacement(side, 'center'),
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift({ padding: 8 }), fitWindow],
  });
  useEscape(open, () => {
    const hasFocus = refs.floating.current?.contains(document.activeElement);
    // With the reason, the focus that goes back does not open the card again.
    context.onOpenChange(false, undefined, 'escape-key');
    if (hasFocus) (refs.domReference.current as HTMLElement | null)?.focus();
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    // The pointer can cross the gap to the card.
    useHover(context, { delay: { open: 120, close: 60 }, handleClose: safePolygon() }),
    useFocus(context),
    useDismiss(context, { escapeKey: false }),
    // Not a tooltip: those may not hold links or buttons.
    useRole(context, { role: 'dialog' }),
  ]);

  return (
    <>
      {cloneElement(
        trigger,
        getReferenceProps({
          ...triggerProps,
          id: triggerId,
          ref: composeRefs(getElementRef<HTMLElement>(trigger), refs.setReference),
        }),
      )}
      {open ? (
        <FloatingPortal {...portalRoot(refs.domReference.current)}>
          <FloatingFocusManager
            context={context}
            modal={false}
            initialFocus={-1}
            returnFocus={false}
          >
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              {...getFloatingProps({
                'aria-labelledby': triggerId,
                className:
                  'oui:z-[9999] oui:max-w-[min(20rem,calc(100vw-1rem))] oui:rounded-[var(--radius-sm)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-tooltip-bg)] oui:px-2 oui:py-1 oui:text-[var(--color-tooltip-fg)] oui:shadow-[var(--shadow-lg)]',
              })}
            >
              <div className="oui:w-72 oui:max-w-full oui:p-1 oui:text-sm oui:font-medium">
                {children}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      ) : null}
    </>
  );
}

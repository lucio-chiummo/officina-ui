import {
  FloatingArrow,
  FloatingPortal,
  arrow,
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
import { cn } from '@lib/utils/cn';
import {
  cloneElement,
  isValidElement,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  composeRefs,
  getElementRef,
  toPlacement,
  type FloatingAlign,
  type FloatingSide,
} from '../_internal/floating';

export type TooltipProps = {
  /** Tooltip body shown on hover/focus. */
  content: ReactNode;
  /** The single trigger element the tooltip is attached to. */
  children: ReactElement;
  /** Preferred side to position against the trigger. */
  side?: FloatingSide;
  /** Alignment along the chosen side. */
  align?: FloatingAlign;
  /** Hover open delay in milliseconds. */
  delayMs?: number;
  /** Gap in pixels between trigger and tooltip. */
  sideOffset?: number;
  /** Disable the tooltip entirely. */
  disabled?: boolean;
};

export function Tooltip({
  content,
  children,
  side = 'top',
  align = 'center',
  delayMs = 200,
  sideOffset = 6,
  disabled: disabledProp,
}: TooltipProps) {
  // Nothing to say is no reason for an empty bubble.
  const disabled = disabledProp || content === undefined || content === null || content === '';
  const [open, setOpen] = useState(false);
  const arrowRef = useRef(null);
  const floating = useFloating({
    open: disabled ? false : open,
    onOpenChange: setOpen,
    placement: toPlacement(side, align),
    whileElementsMounted: autoUpdate,
    middleware: [offset(sideOffset), flip(), shift({ padding: 8 }), arrow({ element: arrowRef })],
  });
  const hover = useHover(floating.context, {
    delay: { open: delayMs, close: 60 },
    enabled: !disabled,
    // Lets the pointer cross the gap to the tooltip at any speed (WCAG 1.4.13).
    handleClose: safePolygon(),
  });
  const focus = useFocus(floating.context, { enabled: !disabled });
  const dismiss = useDismiss(floating.context);
  const role = useRole(floating.context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role]);
  const trigger = isValidElement(children)
    ? (() => {
        const childProps = children.props as Record<string, unknown>;
        // The trigger keeps its own description, such as an error, and gets the tooltip after it.
        const describedBy = [
          childProps['aria-describedby'],
          open && !disabled ? floating.context.floatingId : undefined,
        ]
          .filter(Boolean)
          .join(' ');
        return cloneElement(
          children,
          getReferenceProps({
            ...childProps,
            'aria-describedby': describedBy || undefined,
            ref: composeRefs(getElementRef<HTMLElement>(children), floating.refs.setReference),
          }),
        );
      })()
    : children;

  return (
    <>
      {trigger}
      {open && !disabled ? (
        <FloatingPortal>
          <div
            ref={floating.refs.setFloating}
            style={floating.floatingStyles}
            {...getFloatingProps({
              className: cn(
                'oui:z-[9999] oui:max-w-xs oui:rounded-[var(--radius-sm)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-tooltip-bg)] oui:px-2 oui:py-1',
                'oui:text-xs oui:font-medium oui:text-[var(--color-tooltip-fg)] oui:shadow-[var(--shadow-lg)]',
                'oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
              ),
            })}
          >
            {content}
            <FloatingArrow
              ref={arrowRef}
              context={floating.context}
              className="oui:fill-[var(--color-tooltip-bg)]"
            />
          </div>
        </FloatingPortal>
      ) : null}
    </>
  );
}

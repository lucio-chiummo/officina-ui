import {
  FloatingFocusManager,
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  composeRefs,
  getElementRef,
  portalRoot,
  toPlacement,
  type FloatingAlign,
  type FloatingSide,
} from '../_internal/floating';

export type PopoverProps = {
  /** Element that toggles the popover; receives the trigger props. */
  trigger: ReactElement;
  /** Panel content, or a render function receiving a `close` callback. */
  children: ReactNode | ((api: { close: () => void }) => ReactNode);
  /** Preferred side of the trigger to position against. */
  side?: FloatingSide;
  /** Alignment along the chosen side. */
  align?: FloatingAlign;
  /** Gap in pixels between trigger and panel. */
  sideOffset?: number;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Trap focus and block outside interaction while open. */
  modal?: boolean;
  className?: string;
};

/** Scrolls a panel that is taller than the room in the window, such as a calendar when zoomed in. */
const fitWindow = size({
  padding: 8,
  apply({ availableHeight, elements: { floating } }) {
    const border = floating.offsetHeight - floating.clientHeight;
    const isTooTall = floating.scrollHeight + border > availableHeight;
    // What the classes say, without our own limit. Measure nothing between here and setting the
    // limit again: a layout without it would scroll the panel back to the top.
    floating.style.maxHeight = '';
    const own = Number.parseFloat(getComputedStyle(floating).maxHeight);
    floating.style.overflowY = isTooTall ? 'auto' : '';
    if (isTooTall && !(own < availableHeight)) {
      floating.style.maxHeight = `${String(Math.floor(availableHeight))}px`;
    }
  },
});

export function Popover({
  trigger,
  children,
  side = 'bottom',
  align = 'start',
  sideOffset = 8,
  open,
  defaultOpen = false,
  onOpenChange,
  modal = false,
  className,
}: PopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const actualOpen = open ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  useEscape(actualOpen, () => setOpen(false));

  const generatedId = useId();
  const triggerId = isValidElement<{ id?: string }>(trigger)
    ? (trigger.props.id ?? generatedId)
    : undefined;

  const floating = useFloating({
    open: actualOpen,
    onOpenChange: setOpen,
    strategy: 'fixed',
    placement: toPlacement(side, align),
    whileElementsMounted: autoUpdate,
    middleware: [offset(sideOffset), flip(), shift({ padding: 8 }), fitWindow],
  });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useClick(floating.context),
    useDismiss(floating.context, { escapeKey: false }),
    // Not a menu: the content is free, and a menu may only contain menu items.
    useRole(floating.context, { role: 'dialog' }),
  ]);
  const renderedTrigger = isValidElement(trigger)
    ? (() => {
        const triggerProps = trigger.props as Record<string, unknown>;
        return cloneElement(
          trigger,
          getReferenceProps({
            ...triggerProps,
            id: triggerId,
            ref: composeRefs(getElementRef<HTMLElement>(trigger), floating.refs.setReference),
          }),
        );
      })()
    : trigger;

  return (
    <>
      {renderedTrigger}
      {actualOpen ? (
        <FloatingPortal {...portalRoot(floating.refs.domReference.current)}>
          <FloatingFocusManager context={floating.context} modal={modal}>
            <div
              ref={floating.refs.setFloating}
              style={floating.floatingStyles}
              {...getFloatingProps({
                // A dialog needs a name: what opened it says what it is for.
                'aria-labelledby': triggerId,
                className: cn(
                  'oui:z-[9998] oui:min-w-52 oui:max-w-[min(24rem,calc(100vw-1rem))] oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)]',
                  'oui:bg-[var(--color-bg-base)] oui:p-3.5 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-xl)] oui:outline-none oui:focus:outline-none oui:focus-visible:outline-none',
                  'oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
                  className,
                ),
              })}
            >
              {typeof children === 'function'
                ? children({ close: () => setOpen(false) })
                : children}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      ) : null}
    </>
  );
}

import { keepKey, onMenuKeyDown } from '@lib/keyboard';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { portalRoot } from '../_internal/floating';

export type ContextMenuItem = {
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  onClick?: () => void;
};

export type ContextMenuProps = {
  /**
   * Target region that opens the menu on right-click. Put something that can have focus in it,
   * such as a button or a link, so that the menu key and Shift+F10 open it too.
   */
  children: ReactNode;
  /** Menu entries. */
  items: ContextMenuItem[];
  className?: string;
  /** Name of the menu for screen readers, such as "Actions for this file". */
  'aria-label'?: string;
};

export function ContextMenu({
  children,
  items,
  className,
  'aria-label': ariaLabel,
}: ContextMenuProps) {
  const keys = uniqueKeys(items.map((item) => item.label));
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const returnFocusTo = useRef<Element | null>(null);
  const isOpen = point !== null;

  /** Closes the menu. Focus goes back to where it was, unless the action moved it. */
  const close = () => {
    const hadFocus = ref.current?.contains(document.activeElement);
    setPoint(null);
    if (hadFocus && returnFocusTo.current instanceof HTMLElement) returnFocusTo.current.focus();
  };

  // The point was chosen with a guess of the size, which long labels and large text exceed.
  useEffect(() => {
    const menu = ref.current?.getBoundingClientRect();
    if (!menu || !point) return;
    const x = Math.max(8, Math.min(point.x, window.innerWidth - menu.width - 8));
    const y = Math.max(8, Math.min(point.y, window.innerHeight - menu.height - 8));
    if (x !== point.x || y !== point.y) setPoint({ x, y });
  }, [point]);

  useEffect(() => {
    if (!isOpen) return;
    // The menu itself takes focus, as when a menu of the system opens: the arrow keys go to an item.
    ref.current?.focus();
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setPoint(null);
    };
    // A right click is not a click, and opens the menu of another region.
    const onContextMenu = (event: MouseEvent) => {
      if (!regionRef.current?.contains(event.target as Node)) onClick(event);
    };
    window.addEventListener('click', onClick);
    window.addEventListener('contextmenu', onContextMenu, true);
    return () => {
      window.removeEventListener('click', onClick);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [isOpen]);

  return (
    <div
      ref={regionRef}
      className={className}
      onContextMenu={(event) => {
        const isInMenu = ref.current?.contains(event.target as Node);
        if (event.defaultPrevented && !isInMenu) {
          // For a region inside this one, which shows its own menu.
          setPoint(null);
          return;
        }
        event.preventDefault();
        if (isInMenu) return;
        if (!isOpen) returnFocusTo.current = document.activeElement;
        const menuWidth = 220;
        const menuHeight = Math.max(44, items.length * 36 + 8);
        const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8);
        const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8);
        setPoint({ x: Math.max(8, x), y: Math.max(8, y) });
      }}
    >
      {children}
      {point
        ? createPortal(
            <div className="officina-ui oui:contents">
              <div
                ref={ref}
                role="menu"
                aria-label={ariaLabel}
                tabIndex={-1}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    // Only the menu closes, not a dialog around it.
                    keepKey(event);
                    close();
                  } else if (event.key === 'Tab') {
                    event.preventDefault();
                    close();
                  } else onMenuKeyDown(event);
                }}
                className="oui:fixed oui:z-[9998] oui:max-h-[calc(100dvh-1rem)] oui:w-max oui:max-w-[calc(100vw-1rem)] oui:min-w-44 oui:overflow-y-auto oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:outline-none"
                style={{ left: point.x, top: point.y }}
              >
                {items.map((item, index) => (
                  <button
                    key={keys[index]}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    disabled={item.disabled}
                    onClick={() => {
                      close();
                      item.onClick?.();
                    }}
                    className={cn(
                      'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2.5 oui:py-1.5 oui:text-start oui:text-sm oui:outline-none oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:disabled:opacity-45',
                      item.danger && 'oui:text-[var(--color-danger-fg)]',
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>
            </div>,
            // `fixed` is relative to an element with a transform, such as a row of a virtual list.
            portalRoot(regionRef.current).root ?? document.body,
          )
        : null}
    </div>
  );
}

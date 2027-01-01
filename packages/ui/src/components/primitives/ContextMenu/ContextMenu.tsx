import { cn } from '@lib/utils/cn';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export type ContextMenuItem = {
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  onClick?: () => void;
};

export type ContextMenuProps = {
  /** Target region that opens the menu on right-click. */
  children: ReactNode;
  /** Menu entries, including separators and nested items. */
  items: ContextMenuItem[];
  className?: string;
};

export function ContextMenu({ children, items, className }: ContextMenuProps) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setPoint(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPoint(null);
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);
  return (
    <div
      className={className}
      onContextMenu={(event) => {
        event.preventDefault();
        const menuWidth = 220;
        const menuHeight = Math.max(44, items.length * 36 + 8);
        const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8);
        const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8);
        setPoint({ x: Math.max(8, x), y: Math.max(8, y) });
      }}
    >
      {children}
      {point ? (
        <div
          ref={ref}
          role="menu"
          className="oui:fixed oui:z-[9997] oui:min-w-44 oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]"
          style={{ left: point.x, top: point.y }}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                item.onClick?.();
                setPoint(null);
              }}
              className={cn(
                'oui:flex oui:w-full oui:items-center oui:gap-2 oui:rounded-md oui:px-2.5 oui:py-1.5 oui:text-start oui:text-sm oui:hover:bg-[var(--color-bg-muted)] oui:disabled:opacity-45',
                item.danger && 'oui:text-[var(--color-danger-fg)]',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

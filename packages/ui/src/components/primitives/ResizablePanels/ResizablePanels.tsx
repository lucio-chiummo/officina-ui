import type { CSSProperties, ComponentProps, ReactNode } from 'react';

import { cn } from '@lib/utils/cn';
import { GripVertical } from 'lucide-react';
import { Group, Panel as BasePanel, Separator as PanelResizeHandle } from 'react-resizable-panels';

export type ResizablePanelsProps = {
  direction: 'horizontal' | 'vertical';
  children: ReactNode;
  autoSaveId?: string;
  className?: string;
};

export function ResizablePanels({
  direction,
  children,
  autoSaveId,
  className,
}: ResizablePanelsProps) {
  return (
    <Group
      orientation={direction}
      className={cn('oui:size-full oui:min-h-0 oui:min-w-0 oui:overflow-hidden', className)}
      {...(autoSaveId ? { id: autoSaveId } : {})}
    >
      {children}
    </Group>
  );
}

export function PanelHandle(props: ComponentProps<typeof PanelResizeHandle>) {
  return (
    <PanelResizeHandle
      {...props}
      className={cn(
        'oui:group oui:relative oui:flex oui:shrink-0 oui:items-center oui:justify-center oui:rounded-sm oui:bg-[var(--color-bg-muted)] oui:select-none',
        'oui:touch-none oui:transition-[background-color,box-shadow,opacity] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
        'oui:hover:bg-[var(--color-accent-muted)] oui:hover:shadow-[var(--shadow-sm)]',
        'oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/25',
        'oui:data-[separator=active]:bg-[var(--color-accent-muted)] oui:data-[separator=focus]:bg-[var(--color-accent-muted)]',
        'oui:aria-[orientation=vertical]:w-3 oui:aria-[orientation=vertical]:cursor-col-resize',
        'oui:aria-[orientation=horizontal]:h-3 oui:aria-[orientation=horizontal]:w-full oui:aria-[orientation=horizontal]:cursor-row-resize',
        props.className,
      )}
    >
      <span className="oui:pointer-events-none oui:absolute oui:rounded-full oui:bg-[var(--color-border-strong)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:group-hover:bg-[var(--color-accent)] oui:group-data-[separator=active]:bg-[var(--color-accent)] oui:group-data-[separator=focus]:bg-[var(--color-accent)] oui:aria-[orientation=horizontal]:h-px oui:aria-[orientation=horizontal]:w-10 oui:aria-[orientation=vertical]:h-10 oui:aria-[orientation=vertical]:w-px" />
      <GripVertical className="oui:pointer-events-none oui:relative oui:z-10 oui:size-3 oui:text-[var(--color-accent)] oui:opacity-70 oui:transition-[color,opacity,transform] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:group-hover:opacity-100 oui:group-data-[separator=active]:opacity-100 oui:group-data-[separator=focus]:opacity-100 oui:aria-[orientation=horizontal]:rotate-90" />
    </PanelResizeHandle>
  );
}

type PanelProps = ComponentProps<typeof BasePanel> & {
  scroll?: 'auto' | 'hidden' | 'x' | 'y';
};

export function Panel({ className, scroll = 'hidden', style, ...props }: PanelProps) {
  const overflowStyle: CSSProperties =
    scroll === 'auto'
      ? {}
      : scroll === 'x'
        ? { overflowX: 'auto', overflowY: 'hidden' }
        : scroll === 'y'
          ? { overflowX: 'hidden', overflowY: 'auto' }
          : { overflow: 'hidden' };

  return (
    <BasePanel
      {...props}
      className={cn('oui:min-h-0 oui:min-w-0 oui:overflow-hidden', className)}
      style={{ ...overflowStyle, ...style }}
    />
  );
}

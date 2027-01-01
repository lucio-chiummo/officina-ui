import type { CSSProperties, ComponentProps, ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { resizablePanelsText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { GripVertical } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import {
  Group,
  Panel as BasePanel,
  Separator as PanelResizeHandle,
  useGroupRef,
  type Layout,
} from 'react-resizable-panels';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const storageKey = (id: string, panels: number) => `officina.panels.${id}.${panels}`;

/** The saved sizes, in percent and in the order of the panels. */
function readSizes(id: string, panels: number): number[] | null {
  try {
    const sizes: unknown = JSON.parse(localStorage.getItem(storageKey(id, panels)) ?? 'null');
    const usable =
      Array.isArray(sizes) &&
      sizes.length === panels &&
      sizes.every((size) => typeof size === 'number' && size >= 0) &&
      sizes.some((size) => size > 0);
    return usable ? (sizes as number[]) : null;
  } catch {
    // Storage is missing or blocked, or holds something else.
    return null;
  }
}

function saveSizes(id: string, layout: Layout): void {
  const sizes = Object.values(layout);
  try {
    localStorage.setItem(storageKey(id, sizes.length), JSON.stringify(sizes));
  } catch {
    // Storage is missing, blocked or full: the panels work without it.
  }
}

export type ResizablePanelsProps = {
  /** Axis the panels are laid out along. */
  direction: 'horizontal' | 'vertical';
  children: ReactNode;
  /** Keeps the sizes the user chooses in `localStorage`, under this name. Use a different one for each layout. */
  autoSaveId?: string;
  className?: string;
};

export function ResizablePanels({
  direction,
  children,
  autoSaveId,
  className,
}: ResizablePanelsProps) {
  const groupRef = useGroupRef();
  const restored = useRef(false);

  // After mounting rather than through `defaultLayout`, so the first render matches the
  // server's. By position, because the ids of panels without one change between visits.
  const restore = useCallback(() => {
    const ids = Object.keys(groupRef.current?.getLayout() ?? {});
    // Hidden panels have no layout yet: wait for it.
    if (!autoSaveId || ids.length === 0) return;
    restored.current = true;
    const sizes = readSizes(autoSaveId, ids.length);
    if (sizes) {
      groupRef.current?.setLayout(
        Object.fromEntries(ids.map((id, index) => [id, sizes[index] ?? 0])),
      );
    }
  }, [autoSaveId, groupRef]);

  const mounted = useRef(false);
  useIsomorphicLayoutEffect(() => {
    mounted.current = true;
    restored.current = false;
    restore();
    return () => {
      mounted.current = false;
    };
  }, [restore]);

  const onLayoutChanged = (layout: Layout) => {
    if (!autoSaveId || !mounted.current) return;
    if (restored.current) saveSizes(autoSaveId, layout);
    else restore();
  };

  return (
    <Group
      groupRef={groupRef}
      onLayoutChanged={onLayoutChanged}
      orientation={direction}
      className={cn('oui:size-full oui:min-h-0 oui:min-w-0 oui:overflow-hidden', className)}
      {...(autoSaveId ? { id: autoSaveId } : {})}
    >
      {children}
    </Group>
  );
}

export function PanelHandle(props: ComponentProps<typeof PanelResizeHandle>) {
  const t = useMessages('resizablePanels', resizablePanelsText);
  return (
    <PanelResizeHandle
      aria-label={props['aria-labelledby'] ? undefined : t.handle}
      {...props}
      className={cn(
        'oui:group oui:relative oui:flex oui:shrink-0 oui:items-center oui:justify-center oui:rounded-sm oui:bg-[var(--color-bg-muted)] oui:select-none',
        'oui:touch-none oui:transition-[background-color,box-shadow,opacity] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
        'oui:hover:bg-[var(--color-accent-muted)] oui:hover:shadow-[var(--shadow-sm)]',
        'oui:focus:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]',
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

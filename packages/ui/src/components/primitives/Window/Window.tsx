import { useMessages } from '@lib/i18n/context';
import { windowText } from '@lib/i18n/messages';
import { useEscape } from '@lib/useEscape';
import { useOpener } from '@lib/useOpener';
import { cn } from '@lib/utils/cn';
import { Maximize2, Minimize2, Move, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

import { Portal } from '../Portal';

export type WindowProps = {
  /** Whether the window is open (controlled). */
  open: boolean;
  /** Called when the window is closed. */
  onClose: () => void;
  /** Window title bar content. */
  title: ReactNode;
  /** Window body content. */
  children: ReactNode;
  /** Starting top-left position in pixels. */
  initialPosition?: { x: number; y: number };
  /** Starting size in pixels. */
  initialSize?: { width: number; height: number };
  /** Minimum width when resizing. */
  minWidth?: number;
  /** Minimum height when resizing. */
  minHeight?: number;
  /** Allow the user to resize the window. */
  resizable?: boolean;
  /** Show the maximize control. */
  maximizable?: boolean;
  /** Stack order among multiple windows. */
  zIndex?: number;
  /** Called when the window gains focus (e.g. to raise it). */
  onFocus?: () => void;
  /** Extra classes for the window container. */
  className?: string;
};

/** Leaves a part of the title bar on the screen, to bring the window back by. */
const keepInView = (x: number, y: number) => ({
  x: Math.max(Math.min(x, window.innerWidth - 80), 0),
  y: Math.max(Math.min(y, window.innerHeight - 40), 0),
});

/**
 * Draggable, resizable floating window. Non-modal — page behind stays
 * interactive. For multi-window dashboards, tool palettes, and pop-out panels.
 */
export function Window({
  open,
  onClose,
  title,
  children,
  initialPosition = { x: 80, y: 80 },
  initialSize = { width: 480, height: 360 },
  minWidth = 280,
  minHeight = 160,
  resizable = true,
  maximizable = true,
  zIndex = 50,
  onFocus,
  className,
}: WindowProps) {
  const t = useMessages('window', windowText);
  const [position, setPosition] = useState(initialPosition);
  const [size, setSize] = useState(initialSize);
  const latestSize = useRef(size);
  latestSize.current = size;
  const [maximized, setMaximized] = useState(false);
  const dragState = useRef<{
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origin: { x: number; y: number; width: number; height: number };
  } | null>(null);

  const onPointerMove = useCallback(
    (event: PointerEvent) => {
      const drag = dragState.current;
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (drag.mode === 'move') {
        setPosition(keepInView(drag.origin.x + dx, drag.origin.y + dy));
      } else {
        setSize({
          width: Math.max(drag.origin.width + dx, minWidth),
          height: Math.max(drag.origin.height + dy, minHeight),
        });
      }
    },
    [minWidth, minHeight],
  );

  const endDrag = useCallback(() => {
    dragState.current = null;
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', endDrag);
    document.removeEventListener('pointercancel', endDrag);
  }, [onPointerMove]);

  useEffect(() => {
    if (!open) endDrag();
    return endDrag;
  }, [open, endDrag]);

  // All of it is in view when it opens, and stays so when the window of the browser gets smaller, as
  // with zoom: otherwise its buttons could be out of reach.
  useEffect(() => {
    if (!open) return undefined;
    const fit = () => {
      setPosition(({ x, y }) => ({
        x: Math.max(Math.min(x, window.innerWidth - latestSize.current.width), 0),
        y: Math.max(Math.min(y, window.innerHeight - latestSize.current.height), 0),
      }));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [open]);

  const startDrag = (mode: 'move' | 'resize') => (event: ReactPointerEvent) => {
    // The other mouse buttons do not drag.
    if (maximized || event.button > 0) return;
    event.preventDefault();
    dragState.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...position, ...size },
    };
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', endDrag);
    // When the browser or the system takes the touch over.
    document.addEventListener('pointercancel', endDrag);
  };

  const opener = useOpener(open);
  const [frameElement, setFrameElement] = useState<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  useEscape(open, onClose, frameRef);
  useEffect(() => {
    if (!frameElement) return undefined;
    const previous = opener.current;
    frameRef.current = frameElement;
    // The content may have focused a field of its own.
    if (!frameElement.contains(document.activeElement)) frameElement.focus();
    return () => {
      // Only when focus went with the window: the page behind it can be used too.
      if (document.activeElement === document.body) previous?.focus();
    };
  }, [frameElement, opener]);

  const onArrowKey = (mode: 'move' | 'resize') => (event: ReactKeyboardEvent) => {
    const step = event.shiftKey ? 50 : 10;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];
    const [dx = 0, dy = 0] = delta ?? [];
    if (!delta) return;
    event.preventDefault();
    if (mode === 'move') {
      setPosition(({ x, y }) => keepInView(x + dx, y + dy));
    } else {
      setSize(({ width, height }) => ({
        width: Math.max(width + dx, minWidth),
        height: Math.max(height + dy, minHeight),
      }));
    }
  };

  if (!open) return null;

  const frame = maximized
    ? { top: 0, left: 0, width: '100%', height: '100dvh' }
    : { top: position.y, left: position.x, width: size.width, height: size.height };

  return (
    <Portal>
      <div
        ref={setFrameElement}
        role="dialog"
        tabIndex={-1}
        aria-modal="false"
        aria-label={typeof title === 'string' ? title : t.label}
        className={cn(
          'oui:fixed oui:flex oui:max-h-[100dvh] oui:max-w-[100vw] oui:flex-col oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-lg)] oui:outline-none',
          className,
        )}
        style={{ ...frame, zIndex }}
        onPointerDown={onFocus}
        onFocus={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) onFocus?.();
        }}
      >
        <div
          className={cn(
            'oui:flex oui:h-10 oui:shrink-0 oui:items-center oui:justify-between oui:gap-2 oui:border-b oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)] oui:px-3 oui:select-none',
            !maximized && 'oui:cursor-move oui:touch-none',
          )}
          onPointerDown={startDrag('move')}
          onDoubleClick={(event) => {
            // Two quick clicks on a button of the bar are not one on the bar.
            if (maximizable && !(event.target as Element).closest('button'))
              setMaximized((m) => !m);
          }}
        >
          <span className="oui:truncate oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
            {title}
          </span>
          <div className="oui:flex oui:items-center oui:gap-1">
            {maximized ? null : (
              // Also drags: the pointer passes through to the title bar.
              <button
                type="button"
                aria-label={t.move}
                onKeyDown={onArrowKey('move')}
                className="oui:cursor-move oui:rounded oui:p-1 oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
              >
                <Move className="oui:size-3.5" />
              </button>
            )}
            {maximizable ? (
              <button
                type="button"
                aria-label={maximized ? t.restore : t.maximize}
                onClick={() => {
                  setMaximized((m) => !m);
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                className="oui:rounded oui:p-1 oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
              >
                {maximized ? (
                  <Minimize2 className="oui:size-3.5" />
                ) : (
                  <Maximize2 className="oui:size-3.5" />
                )}
              </button>
            ) : null}
            <button
              type="button"
              aria-label={t.close}
              onClick={onClose}
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              className="oui:rounded oui:p-1 oui:text-[var(--color-fg-muted)] oui:hover:bg-[var(--color-danger)]/10 oui:hover:text-[var(--color-danger)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              <X className="oui:size-3.5" />
            </button>
          </div>
        </div>
        <div className="oui:grow oui:overflow-auto oui:p-4">{children}</div>
        {resizable && !maximized ? (
          <button
            type="button"
            aria-label={t.resize}
            onPointerDown={startDrag('resize')}
            onKeyDown={onArrowKey('resize')}
            className="oui:absolute oui:bottom-0 oui:size-6 oui:cursor-nwse-resize oui:touch-none oui:outline-none oui:focus-visible:!bg-[var(--color-accent)]"
            style={{
              // On the right in right-to-left text too: the window hangs from its left corner.
              right: 0,
              background:
                'linear-gradient(135deg, transparent 50%, var(--color-border-strong) 50%)',
              clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
            }}
          />
        ) : null}
      </div>
    </Portal>
  );
}

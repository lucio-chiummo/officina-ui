import { cn } from '@lib/utils/cn';
import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
} from 'react';

export type TextareaAutosizeProps = ComponentPropsWithoutRef<'textarea'> & {
  maxRows?: number;
  minRows?: number;
};

export const TextareaAutosize = forwardRef<HTMLTextAreaElement, TextareaAutosizeProps>(
  function TextareaAutosize(
    { className, maxRows = 8, minRows = 2, onInput, style, value, ...props },
    forwardedRef,
  ) {
    const ref = useRef<HTMLTextAreaElement | null>(null);

    const setRef = useCallback(
      (node: HTMLTextAreaElement | null) => {
        ref.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const resize = useCallback(() => {
      const node = ref.current;
      if (!node) return;
      const computed = window.getComputedStyle(node);
      const lineHeight = Number.parseFloat(computed.lineHeight) || 20;
      node.style.height = 'auto';
      node.style.height = `${String(
        Math.min(node.scrollHeight, lineHeight * maxRows) || lineHeight * minRows,
      )}px`;
    }, [maxRows, minRows]);

    useLayoutEffect(() => {
      resize();
    }, [resize, value]);

    return (
      <textarea
        ref={setRef}
        data-density-control="textarea"
        rows={minRows}
        value={value}
        onInput={(event) => {
          resize();
          onInput?.(event);
        }}
        {...props}
        className={cn(
          'oui:w-full oui:resize-none oui:rounded-md oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-xs)] oui:transition-[border-color,box-shadow] oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20 oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
          className,
        )}
        style={{ maxHeight: `${String(maxRows * 1.5)}rem`, ...style }}
      />
    );
  },
);

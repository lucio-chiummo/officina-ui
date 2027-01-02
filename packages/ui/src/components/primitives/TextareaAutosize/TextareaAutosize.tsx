import { cn } from '@lib/utils/cn';
import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
} from 'react';

export type TextareaAutosizeProps = ComponentPropsWithoutRef<'textarea'> & {
  /** Lines shown before the text scrolls. Defaults to 8. */
  maxRows?: number;
  /** Lines shown when there is less text. Defaults to 2. */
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
      const sum = (...sizes: string[]) =>
        sizes.reduce((total, size) => total + (Number.parseFloat(size) || 0), 0);
      const padding = sum(computed.paddingTop, computed.paddingBottom);
      const border = sum(computed.borderTopWidth, computed.borderBottomWidth);
      node.style.height = 'auto';
      // The scroll height has the padding in it, and not the border.
      const text = (node.scrollHeight || lineHeight * minRows + padding) + border;
      const limit = lineHeight * maxRows + padding + border;
      node.style.height = `${String(Math.min(text, limit))}px`;
      node.style.overflowY = text > limit ? 'auto' : 'hidden';
    }, [maxRows, minRows]);

    useLayoutEffect(() => {
      resize();
    }, [resize, value]);

    // An uncontrolled field gets its first text back, without an event of its own.
    useEffect(() => {
      const form = ref.current?.form;
      if (!form) return;
      let timer: ReturnType<typeof setTimeout> | undefined;
      // The event comes before the fields change.
      const onReset = () => {
        timer = setTimeout(resize);
      };
      form.addEventListener('reset', onReset);
      return () => {
        clearTimeout(timer);
        form.removeEventListener('reset', onReset);
      };
    }, [resize]);

    // Text wraps differently when the field gets wider or narrower.
    useEffect(() => {
      const node = ref.current;
      if (!node || typeof ResizeObserver === 'undefined') return;
      let width = node.clientWidth;
      const observer = new ResizeObserver(() => {
        if (node.clientWidth === width) return;
        width = node.clientWidth;
        resize();
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, [resize]);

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
          'oui:w-full oui:resize-none oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:shadow-[var(--shadow-xs)] oui:transition-[border-color,box-shadow] oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20 oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
          'oui:aria-[invalid=true]:border-[var(--color-danger)]',
          className,
        )}
        style={style}
      />
    );
  },
);

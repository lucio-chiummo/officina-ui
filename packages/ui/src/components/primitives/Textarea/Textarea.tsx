import { cn } from '@lib/utils/cn';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type TextareaProps = ComponentPropsWithoutRef<'textarea'>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      data-density-control="textarea"
      {...props}
      className={cn(
        'oui:block oui:min-h-[80px] oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)]',
        'oui:bg-[var(--color-bg-base)] oui:text-sm oui:text-[var(--color-fg-base)]',
        'oui:px-3 oui:py-2',
        'oui:placeholder:text-[var(--color-fg-subtle)]',
        'oui:transition-[border-color,box-shadow] oui:duration-[var(--duration-fast)]',
        'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none',
        'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
        'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-2 oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]',
        className,
      )}
    />
  );
});

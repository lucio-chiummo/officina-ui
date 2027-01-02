import { cn } from '@lib/utils/cn';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type SelectProps = ComponentPropsWithoutRef<'select'>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, ...props },
  ref,
) {
  // With these, the browser shows a list of options in place of one line.
  const isList = Boolean(props.multiple) || Number(props.size) > 1;
  return (
    <select
      ref={ref}
      data-density-control={isList ? undefined : 'input'}
      {...props}
      className={cn(
        'oui:block oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)]',
        isList ? 'oui:py-1' : 'oui:h-9',
        'oui:bg-[var(--color-bg-base)] oui:text-sm oui:text-[var(--color-fg-base)]',
        'oui:appearance-none oui:ps-3 oui:pe-8',
        'oui:transition-[border-color,box-shadow] oui:duration-[var(--duration-fast)]',
        'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none',
        'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
        'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-2 oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]',
        // The arrow: two diagonal strokes, in the theme's color, at the end of the field.
        'oui:[background-image:linear-gradient(to_top_right,transparent_calc(50%_-_0.8px),var(--color-fg-muted)_calc(50%_-_0.8px),var(--color-fg-muted)_calc(50%_+_0.8px),transparent_calc(50%_+_0.8px)),linear-gradient(to_top_left,transparent_calc(50%_-_0.8px),var(--color-fg-muted)_calc(50%_-_0.8px),var(--color-fg-muted)_calc(50%_+_0.8px),transparent_calc(50%_+_0.8px))]',
        'oui:[background-size:5px_5px] oui:[background-repeat:no-repeat]',
        'oui:[background-position:calc(100%_-_16px)_center,calc(100%_-_11px)_center]',
        'oui:rtl:[background-position:11px_center,16px_center]',
        isList && 'oui:[background-image:none]',
        className,
      )}
    />
  );
});

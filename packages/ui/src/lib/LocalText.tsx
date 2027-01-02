import { useHydrated } from '@lib/useHydrated';
import { type ComponentPropsWithoutRef } from 'react';

type LocalTextProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  children: string;
};

/**
 * Text that depends on the time zone or the language of the browser. The server shows its own
 * version, and the span is replaced as soon as React has taken over its HTML.
 */
export function LocalText({ children, ...props }: LocalTextProps) {
  const isHydrated = useHydrated();
  return (
    <span {...props} key={String(isHydrated)} suppressHydrationWarning>
      {children}
    </span>
  );
}

import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

export type ButtonGroupProps = {
  children: ReactNode;
  orientation?: 'horizontal' | 'vertical';
  attached?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

export function ButtonGroup({
  children,
  orientation = 'horizontal',
  attached = true,
  className,
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      className={cn(
        'oui:inline-flex',
        orientation === 'vertical' && 'oui:flex-col',
        attached &&
          orientation === 'horizontal' &&
          'oui:[&>*:first-child]:rounded-r-none oui:[&>*:last-child]:rounded-l-none oui:[&>*:not(:first-child)]:-ml-px oui:[&>*:not(:first-child):not(:last-child)]:rounded-none',
        attached &&
          orientation === 'vertical' &&
          'oui:[&>*:first-child]:rounded-b-none oui:[&>*:last-child]:rounded-t-none oui:[&>*:not(:first-child)]:-mt-px oui:[&>*:not(:first-child):not(:last-child)]:rounded-none',
        className,
      )}
    >
      {children}
    </div>
  );
}

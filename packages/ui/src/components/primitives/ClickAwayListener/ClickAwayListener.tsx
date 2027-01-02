import { useClickOutside } from '@hooks/useClickOutside';
import { useRef, type ReactNode } from 'react';

export type ClickAwayListenerProps = {
  children: ReactNode;
  className?: string;
  onClickAway: (event: MouseEvent | TouchEvent) => void;
};

export function ClickAwayListener({ children, className, onClickAway }: ClickAwayListenerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useClickOutside(ref, onClickAway);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

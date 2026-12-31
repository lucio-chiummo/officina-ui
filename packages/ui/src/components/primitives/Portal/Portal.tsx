import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type PortalProps = {
  children: ReactNode;
  container?: Element | DocumentFragment | null;
  disabled?: boolean;
};

export function Portal({ children, container, disabled }: PortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (disabled || !mounted) return children;
  // Overlays leave the app's own .officina-ui element, so the wrapper carries
  // the reset with them. `contents` keeps it out of the layout.
  return createPortal(
    <div className="officina-ui oui:contents">{children}</div>,
    container ?? document.body,
  );
}

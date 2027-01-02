import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type PortalProps = {
  /** Content to render somewhere else in the page. */
  children: ReactNode;
  /** Where to render it. Defaults to the end of the page. */
  container?: Element | DocumentFragment | null;
  /** Render the content in place. */
  disabled?: boolean;
};

export function Portal({ children, container, disabled }: PortalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (disabled) return children;
  // Showing the children here first would mount them twice, and lose their state in between.
  if (!mounted) return null;
  // Overlays leave the app's own .officina-ui element, so the wrapper carries
  // the reset with them. `contents` keeps it out of the layout.
  return createPortal(
    <div className="officina-ui oui:contents">{children}</div>,
    container ?? document.body,
  );
}

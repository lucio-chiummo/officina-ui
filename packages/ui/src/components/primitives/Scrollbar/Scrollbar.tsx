import { cn } from '@lib/utils/cn';
import { useThemeStore } from '@stores/theme.store';
// overlayscrollbars.css ships via styles.css — see packages/ui/src/styles.css.
import {
  OverlayScrollbarsComponent,
  type OverlayScrollbarsComponentProps,
} from 'overlayscrollbars-react';

type ScrollbarProps = OverlayScrollbarsComponentProps & { className?: string };

export function Scrollbar({ className, events, ...rest }: ScrollbarProps) {
  const mode = useThemeStore((s) => s.mode);
  // OverlayScrollbars names themes by handle colour: light handles for a dark page.
  const osTheme = mode === 'dark' ? 'os-theme-light' : 'os-theme-dark';
  return (
    <OverlayScrollbarsComponent
      defer
      options={{ scrollbars: { autoHide: 'leave', theme: osTheme } }}
      className={cn('officina-scrollbar', className)}
      events={{
        ...events,
        initialized: (instance) => {
          // Keyboard users scroll the content with the arrow keys once it has focus.
          instance.elements().viewport.tabIndex = 0;
          if (typeof events === 'object' && events && typeof events.initialized === 'function') {
            events.initialized(instance);
          }
        },
      }}
      {...rest}
    />
  );
}

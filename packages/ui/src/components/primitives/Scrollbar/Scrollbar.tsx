import { useOfficina } from '@lib/i18n/context';
import { cn } from '@lib/utils/cn';
import { useThemeStore } from '@stores/theme.store';
// overlayscrollbars.css ships via styles.css — see packages/ui/src/styles.css.
import { OverlayScrollbars } from 'overlayscrollbars';
import {
  OverlayScrollbarsComponent,
  type OverlayScrollbarsComponentProps,
} from 'overlayscrollbars-react';
import { useInsertionEffect } from 'react';

type ScrollbarProps = OverlayScrollbarsComponentProps & { className?: string };

export function Scrollbar({ className, events, ...rest }: ScrollbarProps) {
  const { nonce } = useOfficina();
  // The library measures the page with a <style> tag, once, when the first one starts. This runs
  // before that: a strict content security policy needs the nonce on the tag.
  useInsertionEffect(() => {
    if (nonce) OverlayScrollbars.nonce(nonce);
  }, [nonce]);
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

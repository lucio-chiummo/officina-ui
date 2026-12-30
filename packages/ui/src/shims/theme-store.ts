import { useSyncExternalStore } from 'react';

/**
 * Standalone replacement for the template's Zustand theme store.
 *
 * The published library must not depend on the commercial app's stores, so the
 * template's Zustand theme-store import is aliased to this shim at build time.
 * Components only read `mode`. It follows the same rule as tokens.css: dark
 * when the root element has the `dark` class or `data-theme="dark"`, light
 * otherwise. The OS preference is deliberately ignored, because the tokens
 * ignore it too and the two must agree.
 */
export type ThemeMode = 'light' | 'dark';

type ThemeState = { mode: ThemeMode };

function getMode(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  return root.classList.contains('dark') || root.getAttribute('data-theme') === 'dark'
    ? 'dark'
    : 'light';
}

function subscribe(onChange: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme'],
  });
  return () => observer.disconnect();
}

/** Mirrors the Zustand selector signature used across primitives. */
export function useThemeStore<T>(selector: (state: ThemeState) => T): T {
  const mode = useSyncExternalStore(subscribe, getMode, () => 'light' as const);
  return selector({ mode });
}

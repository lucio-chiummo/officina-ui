import { useSyncExternalStore } from 'react';

interface WindowSize {
  width: number;
  height: number;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** The size of the window. 0 by 0 on the server and while the page hydrates, so that both agree. */
export function useWindowSize(): WindowSize {
  const width = useSyncExternalStore(
    subscribe,
    () => window.innerWidth,
    () => 0,
  );
  const height = useSyncExternalStore(
    subscribe,
    () => window.innerHeight,
    () => 0,
  );
  return { width, height };
}

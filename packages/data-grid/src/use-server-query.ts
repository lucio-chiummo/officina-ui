import { useEffect, useRef } from 'react';

import type { UseFiltersReturn } from './Filters';

/**
 * Reports the query when it is another one. Not for every new `fields` or callback: an app that writes
 * them in its component and keeps the query in state would render forever.
 */
export function useServerQuery<TRow>(
  { mode, queryParams, queryString }: UseFiltersReturn<TRow>,
  onServerQueryChange: ((params: URLSearchParams) => void) | undefined,
) {
  const report = useRef(() => {});
  report.current = () => onServerQueryChange?.(queryParams);
  useEffect(() => {
    if (mode === 'server') report.current();
  }, [mode, queryString]);
}

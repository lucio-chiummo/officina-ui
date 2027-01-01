import { useCallback, useEffect, useRef, useState } from 'react';

type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

interface UseAsyncState<T> {
  status: AsyncStatus;
  data: T | null;
  error: Error | null;
  loading: boolean;
}

export function useAsync<T>(asyncFn: () => Promise<T>, immediate = false) {
  const [state, setState] = useState<UseAsyncState<T>>({
    status: 'idle',
    data: null,
    error: null,
    loading: false,
  });

  const fnRef = useRef(asyncFn);
  fnRef.current = asyncFn;
  const mounted = useRef(true);
  const lastRun = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const execute = useCallback(async () => {
    // An earlier call that answers late must not replace the result of a later one.
    const run = (lastRun.current += 1);
    const isCurrent = () => mounted.current && run === lastRun.current;
    setState({ status: 'loading', data: null, error: null, loading: true });
    try {
      const data = await fnRef.current();
      if (isCurrent()) setState({ status: 'success', data, error: null, loading: false });
    } catch (err) {
      if (isCurrent())
        setState({
          status: 'error',
          data: null,
          error: err instanceof Error ? err : new Error(String(err)),
          loading: false,
        });
    }
  }, []);

  useEffect(() => {
    if (immediate) void execute();
  }, [execute, immediate]);

  return { ...state, execute };
}

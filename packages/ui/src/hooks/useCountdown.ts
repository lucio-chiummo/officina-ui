import { useCallback, useEffect, useRef, useState } from 'react';

interface UseCountdownOptions {
  onComplete?: () => void;
}

export function useCountdown(initialSeconds: number, options: UseCountdownOptions = {}) {
  const { onComplete } = options;
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const remaining = useRef(initialSeconds);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Keying the interval on `seconds` restarted it after every tick, so each
  // second's delay was measured from the moment React committed the previous
  // tick — the countdown drifted steadily behind real time. One interval per
  // run, which counts in a ref, keeps it honest. React runs updaters twice in
  // strict mode, so `onComplete` must not be called from one.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      remaining.current = Math.max(0, remaining.current - 1);
      setSeconds(remaining.current);
      if (remaining.current === 0) {
        clearInterval(id);
        setRunning(false);
        onCompleteRef.current?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const start = useCallback(() => setRunning(true), []);
  const pause = useCallback(() => setRunning(false), []);
  const reset = useCallback(
    (s = initialSeconds) => {
      remaining.current = s;
      setSeconds(s);
      setRunning(false);
    },
    [initialSeconds],
  );

  return { seconds, running, start, pause, reset };
}

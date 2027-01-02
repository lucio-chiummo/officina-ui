import { useCallback, useState } from 'react';

export function useList<T>(initial: T[] = []) {
  const [list, setList] = useState<T[]>(initial);

  const push = useCallback((...items: T[]) => setList((l) => [...l, ...items]), []);
  const pop = useCallback(() => setList((l) => l.slice(0, -1)), []);
  const remove = useCallback(
    (index: number) => setList((l) => l.filter((_, i) => i !== index)),
    [],
  );
  const insert = useCallback(
    (index: number, item: T) => setList((l) => [...l.slice(0, index), item, ...l.slice(index)]),
    [],
  );
  const update = useCallback(
    (index: number, item: T) => setList((l) => l.map((v, i) => (i === index ? item : v))),
    [],
  );
  const move = useCallback(
    (from: number, to: number) =>
      setList((l) => {
        // A negative position would count from the end, and -1 often means "not found".
        if (from < 0 || from >= l.length || to < 0) return l;
        const next = [...l];
        next.splice(to, 0, ...next.splice(from, 1));
        return next;
      }),
    [],
  );
  const clear = useCallback(() => setList([]), []);
  const reset = useCallback(() => setList(initial), [initial]);

  return { list, setList, push, pop, remove, insert, update, move, clear, reset };
}

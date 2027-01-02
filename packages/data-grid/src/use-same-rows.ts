import { useEffect, useRef } from 'react';

/**
 * The array of the last render as long as it has the same rows. The filters make a new one whenever
 * the app renders with new `fields`, and the table would sort all rows again for it.
 */
export function useSameRows<TData>(rows: TData[]): TData[] {
  const last = useRef(rows);
  const isSame =
    last.current.length === rows.length && rows.every((row, i) => row === last.current[i]);
  const result = isSame ? last.current : rows;
  useEffect(() => {
    last.current = result;
  }, [result]);
  return result;
}

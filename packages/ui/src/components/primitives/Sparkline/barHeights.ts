/**
 * Heights in percent for a row of small bars. They start at zero, or at the lowest value when that
 * is negative, so that a higher value always has a higher bar.
 */
export function barHeights(data: number[]): number[] {
  const known = data.filter(Number.isFinite);
  const low = Math.min(0, ...known);
  const span = Math.max(0, ...known) - low;
  return data.map((value) =>
    span === 0 || !Number.isFinite(value) ? 0 : Math.round(((value - low) / span) * 100),
  );
}

/**
 * Heights in percent for a row of small bars. They start at zero, or at the lowest value when that
 * is negative, so that a higher value always has a higher bar.
 */
export function barHeights(data: number[]): number[] {
  const low = Math.min(0, ...data);
  const span = Math.max(0, ...data) - low;
  return data.map((value) => (span === 0 ? 0 : Math.round(((value - low) / span) * 100)));
}

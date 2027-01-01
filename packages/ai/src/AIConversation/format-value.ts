/** A tool's input or result as text. */
export function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    // Refers to itself, or is nested too deep for any way to write it.
    return '…';
  }
}

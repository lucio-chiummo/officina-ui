/** `#rrggbb` for what a person typed, or `null`. Short forms count only when they are done. */
export function readHex(text: string, done: boolean): string | null {
  const digits = text.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`;
  if (done && /^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, '$&$&')}`;
  return null;
}

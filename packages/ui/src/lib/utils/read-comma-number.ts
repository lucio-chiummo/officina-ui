/** Thousands in groups, and then a comma: "1.234,56", "1 234,56". */
const GROUPED = /^-?\d{1,3}(?:([.\s'’])\d{3})(?:\1\d{3})*,\d+$/;
/** A comma alone that cannot be between thousands: "12,50", "0,125", "1234,567". */
const COMMA_DECIMALS = /^-?(?:\d+,(?:\d{1,2}|\d{4,})|(?:0|\d{4,}),\d+)$/;
/** Dots that can only be between thousands: "1.234.567". */
const DOTTED_THOUSANDS = /^-?\d{1,3}(?:\.\d{3}){2,}$/;

/**
 * A number with a decimal comma or with dots between its thousands, as a number field takes it.
 * `null` for all others, also for "1,234" and "1.234", which mean different numbers in different
 * languages.
 */
export function readCommaNumber(text: string): string | null {
  const number = text.replace(/^[\s\p{L}\p{Sc}]+|[\s\p{L}\p{Sc}%]+$/gu, '');
  if (GROUPED.test(number) || COMMA_DECIMALS.test(number))
    return number.replace(/[.\s'’]/g, '').replace(',', '.');
  if (DOTTED_THOUSANDS.test(number)) return number.replace(/\./g, '');
  return null;
}

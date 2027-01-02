/** The date, unless it is missing or invalid: what `new Date('')` gives, and `format` throws on. */
export function validDate(date: Date | null | undefined): Date | undefined {
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
}

/** The range without dates that are invalid. */
export function validRange(range: { from?: Date | undefined; to?: Date | undefined }): {
  from: Date | undefined;
  to: Date | undefined;
} {
  return { from: validDate(range.from), to: validDate(range.to) };
}

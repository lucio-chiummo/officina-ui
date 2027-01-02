type FormValueProps = {
  name: string | undefined;
  /** One entry of the form for each. */
  values: readonly unknown[];
  disabled?: boolean | undefined;
};

const asText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'bigint') return value.toString();
  return JSON.stringify(value);
};

/** What a form sends for a control that is a button, or whose text field shows something else. */
export function FormValue({ name, values, disabled }: FormValueProps) {
  if (!name) return null;
  return values.map((value, index) => (
    // eslint-disable-next-line react/no-array-index-key -- it has no state
    <input key={index} type="hidden" name={name} value={asText(value)} disabled={disabled} />
  ));
}

import { commonText, useMessages } from '@officina/ui/internal';
import { SearchInput } from '@officina/ui/search-input';

export type SearchFilterProps = {
  /** Current search text (controlled). */
  value: string;
  /** Called on every keystroke with the raw input value. */
  onChange: (value: string) => void;
  /** Called with the value after `debounceMs` of inactivity. */
  onDebouncedChange?: (value: string) => void;
  /** Debounce window in ms for `onDebouncedChange`. */
  debounceMs?: number;
  /** Placeholder text for the search input. */
  placeholder?: string;
  /** Accessible name of the field. Defaults to the placeholder, or else to "Search". */
  'aria-label'?: string;
  /** Extra classes for the input wrapper. */
  className?: string;
};

export function SearchFilter({
  value,
  onChange,
  onDebouncedChange,
  debounceMs,
  placeholder,
  'aria-label': ariaLabel,
  className,
}: SearchFilterProps) {
  const t = useMessages('common', commonText);
  return (
    <SearchInput
      value={value}
      onChange={onChange}
      aria-label={ariaLabel || placeholder || t.search}
      {...(onDebouncedChange ? { onDebouncedChange } : {})}
      {...(debounceMs !== undefined ? { debounceMs } : {})}
      {...(placeholder ? { placeholder } : {})}
      {...(className ? { className } : {})}
    />
  );
}

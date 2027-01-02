import { useMessages } from '@lib/i18n/context';
import { comboboxText } from '@lib/i18n/messages';
import { useQuery } from '@tanstack/react-query';
import { forwardRef, useCallback, useEffect, useState, type ReactElement, type Ref } from 'react';

import { Combobox, type ComboboxOption, type ComboboxProps } from '../Combobox';

export type AsyncSelectProps<T = string> = Omit<
  ComboboxProps<T>,
  'options' | 'loading' | 'onInputChange'
> & {
  /**
   * Milliseconds without typing before it searches.
   * @default 200
   */
  debounceMs?: number;
  /** Shown when the search fails. */
  errorMessage?: string;
  /** React Query cache key for a query. */
  queryKey: (query: string) => unknown[];
  /** Fetches the options for a query. All of them are shown, in this order. */
  queryFn: (query: string) => Promise<ComboboxOption<T>[]>;
  /**
   * How many characters to type before `queryFn` runs. Defaults to 1.
   * @default 1
   */
  minChars?: number;
  /** Message shown while the query is shorter than `minChars`. */
  minCharsMessage?: string;
  /** The option of a `value` that is set from the start, so that the field can show its label. */
  selectedOption?: ComboboxOption<T>;
};

function AsyncSelectInner<T = string>(
  {
    queryKey,
    queryFn,
    minChars = 1,
    minCharsMessage,
    debounceMs = 200,
    errorMessage,
    selectedOption,
    onChange,
    ...props
  }: AsyncSelectProps<T>,
  ref: Ref<HTMLInputElement>,
) {
  const t = useMessages('combobox', comboboxText);
  const [query, setQuery] = useState('');
  // Later answers do not have the chosen option, and its label would disappear.
  const [picked, setPicked] = useState<ComboboxOption<T>>();
  // What is searched: the text once the person stops typing.
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), debounceMs);
    return () => clearTimeout(timer);
  }, [query, debounceMs]);
  // The field is empty when it opens again, and must not show the answers to the old text.
  const resetQuery = useCallback(() => setQuery(''), []);
  const belowMin = query.length > 0 && query.length < minChars;
  const result = useQuery({
    queryKey: queryKey(search),
    queryFn: () => queryFn(search),
    enabled: search.length >= minChars,
  });
  const isCurrent = search === query;
  const nextEmptyMessage = belowMin
    ? (minCharsMessage ?? t.minChars(minChars))
    : isCurrent && result.isError
      ? (errorMessage ?? t.searchFailed)
      : props.emptyMessage;
  const options = query.length >= minChars && isCurrent ? (result.data ?? []) : [];
  return (
    <Combobox<T>
      {...props}
      options={options}
      isFiltered={false}
      selectedOption={picked && Object.is(picked.value, props.value) ? picked : selectedOption}
      onChange={(next) => {
        setPicked(options.find((option) => Object.is(option.value, next)));
        onChange(next);
      }}
      loading={query.length >= minChars ? !isCurrent || result.isFetching : false}
      {...(nextEmptyMessage !== undefined ? { emptyMessage: nextEmptyMessage } : {})}
      onInputChange={setQuery}
      onQueryReset={resetQuery}
      ref={ref}
    />
  );
}

const ForwardedAsyncSelect = forwardRef(AsyncSelectInner);
ForwardedAsyncSelect.displayName = 'AsyncSelect';

/** The ref goes to the text field. */
export const AsyncSelect = ForwardedAsyncSelect as <T = string>(
  props: AsyncSelectProps<T> & { ref?: Ref<HTMLInputElement> },
) => ReactElement;

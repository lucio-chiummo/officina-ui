import { useMessages } from '@lib/i18n/context';
import { comboboxText } from '@lib/i18n/messages';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Combobox, type ComboboxOption, type ComboboxProps } from '../Combobox';

export type AsyncSelectProps<T = string> = Omit<
  ComboboxProps<T>,
  'options' | 'loading' | 'onInputChange'
> & {
  /** React Query cache key for a query. */
  queryKey: (query: string) => unknown[];
  /** Fetches the options for a query. All of them are shown, in this order. */
  queryFn: (query: string) => Promise<ComboboxOption<T>[]>;
  /** How many characters to type before `queryFn` runs. Defaults to 1. */
  minChars?: number;
  /** Message shown while the query is shorter than `minChars`. */
  minCharsMessage?: string;
  /** The option of a `value` that is set from the start, so that the field can show its label. */
  selectedOption?: ComboboxOption<T>;
};

export function AsyncSelect<T = string>({
  queryKey,
  queryFn,
  minChars = 1,
  minCharsMessage,
  selectedOption,
  onChange,
  ...props
}: AsyncSelectProps<T>) {
  const t = useMessages('combobox', comboboxText);
  const [query, setQuery] = useState('');
  // Later answers do not have the chosen option, and its label would disappear.
  const [picked, setPicked] = useState<ComboboxOption<T>>();
  const belowMin = query.length > 0 && query.length < minChars;
  const result = useQuery({
    queryKey: queryKey(query),
    queryFn: () => queryFn(query),
    enabled: query.length >= minChars,
  });
  const nextEmptyMessage = belowMin
    ? (minCharsMessage ?? t.minChars(minChars))
    : props.emptyMessage;
  const options = query.length >= minChars ? (result.data ?? []) : [];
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
      loading={query.length >= minChars ? result.isFetching : false}
      {...(nextEmptyMessage !== undefined ? { emptyMessage: nextEmptyMessage } : {})}
      onInputChange={setQuery}
    />
  );
}

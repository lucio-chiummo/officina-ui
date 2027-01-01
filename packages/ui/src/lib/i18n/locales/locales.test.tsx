import { Alert } from '@primitives/Alert';
import { Breadcrumb } from '@primitives/Breadcrumb';
import { Carousel } from '@primitives/Carousel';
import { Chat } from '@primitives/Chat';
import { DatePicker } from '@primitives/DatePicker';
import { FileUpload } from '@primitives/FileUpload';
import { NumberInput } from '@primitives/NumberInput';
import { OfficinaProvider } from '@primitives/OfficinaProvider';
import { Pagination } from '@primitives/Pagination';
import { PasswordInput } from '@primitives/PasswordInput';
import { Spinner } from '@primitives/Spinner';
import { Wizard } from '@primitives/Wizard';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { en, type OfficinaMessages } from '../messages';
import { ar } from './ar';
import { de } from './de';

/** Every string in a catalog, functions called with a sample value. */
function strings(messages: object): string[] {
  return Object.values(messages).flatMap((value: unknown) => {
    if (typeof value === 'string') return [value];
    if (typeof value === 'function') {
      const out = (value as (a: string, b: number) => unknown)('X', 2);
      return typeof out === 'string' ? [out] : [];
    }
    return value && typeof value === 'object' ? strings(value) : [];
  });
}

// Words that are the same in the language, or left as they are on purpose.
const SAME: Record<string, string[]> = {
  de: ['Link', 'Agenda', 'Filter', 'Operator', 'X von', 'X bis'],
  ar: [],
};

/** A small app with many of the components that show built-in text. */
function App({ messages }: { messages: OfficinaMessages }) {
  return (
    <OfficinaProvider messages={messages}>
      <Breadcrumb items={[{ label: 'A', href: '#a' }, { label: 'B' }]} />
      <Alert dismissible>Notice</Alert>
      <Pagination page={2} totalPages={5} onPageChange={() => {}} />
      <Carousel>
        <div>One</div>
        <div>Two</div>
      </Carousel>
      <Chat messages={[]} onSend={() => {}} />
      <DatePicker value={undefined} onChange={() => {}} />
      <FileUpload onFiles={() => {}} />
      <NumberInput value={1} onChange={() => {}} />
      <PasswordInput value="" onChange={() => {}} />
      <Spinner />
      <Wizard
        steps={[
          { id: 'a', title: 'A', content: 'Step A' },
          { id: 'b', title: 'B', content: 'Step B' },
        ]}
      />
    </OfficinaProvider>
  );
}

const english = new Set(strings(en).filter((text) => text.length > 2));

describe.each([
  ['de', de],
  ['ar', ar],
])('the %s translation', (code, messages) => {
  it('translates every string', () => {
    const same = strings(messages).filter(
      (text) => english.has(text) && !SAME[code]?.includes(text),
    );
    expect(same).toEqual([]);
  });

  it('leaves no English on screen', () => {
    const { container } = render(<App messages={messages} />);
    const shown = [
      ...[...container.querySelectorAll('*')].flatMap((el) =>
        ['aria-label', 'placeholder', 'title', 'alt']
          .map((name) => el.getAttribute(name))
          .filter((value): value is string => Boolean(value)),
      ),
      ...(container.textContent ?? '').split(/\s{2,}|\n/),
    ];
    // Whole words only: "Date" is in the German "Dateien".
    const word = (text: string) =>
      new RegExp(`(^|[^\\p{L}])${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'u');
    const leaked = [...english].filter(
      (text) => !SAME[code]?.includes(text) && shown.some((value) => word(text).test(value)),
    );
    expect(leaked).toEqual([]);
  });
});

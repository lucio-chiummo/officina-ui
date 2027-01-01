import { OfficinaProvider } from '@officina/ui/officina-provider';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';

import { CodeEditor } from './CodeEditor';

it('puts the nonce of OfficinaProvider on the styles CodeMirror inserts', () => {
  render(
    <OfficinaProvider nonce="r4nd0m">
      <CodeEditor value="const a = 1;" onChange={() => {}} />
    </OfficinaProvider>,
  );
  const styles = [...document.querySelectorAll('style')];
  expect(styles.length).toBeGreaterThan(0);
  expect(
    styles.some((style) => style.nonce === 'r4nd0m' || style.getAttribute('nonce') === 'r4nd0m'),
  ).toBe(true);
});

import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('joins class names', () => {
    expect(cn('a', 'b')).toBe('a b');
  });

  it('drops falsy entries', () => {
    expect(cn('a', false, undefined, null, '', 'b')).toBe('a b');
  });

  it('respects conditional objects from clsx', () => {
    expect(cn('a', { b: true, c: false })).toBe('a b');
  });

  it('merges conflicting Tailwind utilities (last wins)', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4');
    expect(cn('text-sm text-red-500', 'text-lg')).toBe('text-red-500 text-lg');
  });

  it('merges prefixed classes, including variants', () => {
    expect(cn('oui:p-4 oui:hover:bg-red-500', 'oui:p-8 oui:hover:bg-blue-500')).toBe(
      'oui:p-8 oui:hover:bg-blue-500',
    );
  });

  it("keeps an app's own class next to a prefixed one, for the cascade to decide", () => {
    expect(cn('oui:p-4', 'p-8')).toBe('oui:p-4 p-8');
  });
});

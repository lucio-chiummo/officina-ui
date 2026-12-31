import { createRef, version } from 'react';
import { expect, it } from 'vitest';

import { getElementRef } from './floating';

// The React 18 path is covered by `pnpm check:consumer react18`.
it('returns the ref an element was created with', () => {
  const ref = createRef<HTMLButtonElement>();

  expect(version).toMatch(/^19\./);
  expect(getElementRef(<button ref={ref} />)).toBe(ref);
});

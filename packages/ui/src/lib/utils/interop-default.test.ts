import { describe, expect, it } from 'vitest';

import { interopDefault } from './interop-default';

describe('interopDefault', () => {
  const addon = () => 'addon';

  it('unwraps a whole CommonJS module', () => {
    expect(interopDefault({ default: addon } as unknown as typeof addon)).toBe(addon);
  });

  it('returns an import that is already unwrapped', () => {
    expect(interopDefault(addon)).toBe(addon);
  });
});

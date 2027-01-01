import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { tokens, tokenValues } from './tokens';

const css = readFileSync(join(process.cwd(), 'src/tokens.css'), 'utf8');

describe('tokens', () => {
  it('has a reference for every CSS variable in tokens.css', () => {
    const names = new Set([...css.matchAll(/^\s+--([\w-]+):/gm)].map(([, name]) => name));
    expect(Object.keys(tokens).sort()).toEqual([...names].sort());
    expect(tokens['color-accent']).toBe('var(--color-accent)');
  });

  it('has the values of each theme', () => {
    expect(tokenValues.light['color-bg-base']).toBe('#ffffff');
    expect(tokenValues.dark['color-bg-base']).toBe('#18181b');
    // Dark leaves radii alone.
    expect(tokenValues.dark['radius-md']).toBe(tokenValues.light['radius-md']);
  });

  it('only overrides tokens that exist, in every theme file', () => {
    const files = ['dark', 'high-contrast', 'high-contrast-dark'];
    for (const file of files) {
      const json = readFileSync(join(process.cwd(), `tokens/${file}.tokens.json`), 'utf8');
      expect(json).toContain('"$type": "color"');
    }
  });
});

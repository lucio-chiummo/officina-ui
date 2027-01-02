import { describe, expect, it } from 'vitest';

import { isGroup, type FilterFieldDef, type FilterGroup, type FilterState } from './types';
import { countActiveConditions, isStateEmpty, MAX_NESTING_DEPTH, validateState } from './validate';

const fields: FilterFieldDef[] = [
  { id: 'name', label: 'Name', type: 'string' },
  { id: 'age', label: 'Age', type: 'number' },
];

describe('validateState', () => {
  it('strips conditions targeting unknown fields', () => {
    const state: FilterState = {
      root: {
        id: 'r',
        combinator: 'AND',
        conditions: [
          { id: '1', field: 'name', op: 'eq', value: 'a' },
          { id: '2', field: 'unknown', op: 'eq', value: 'x' },
        ],
      },
    };
    const v = validateState(state, fields);
    expect(v.root.conditions).toHaveLength(1);
  });

  it('strips operators not allowed by field type', () => {
    const state: FilterState = {
      root: {
        id: 'r',
        combinator: 'AND',
        conditions: [
          { id: '1', field: 'age', op: 'contains', value: 'x' },
          { id: '2', field: 'age', op: 'gt', value: 5 },
        ],
      },
    };
    const v = validateState(state, fields);
    expect(v.root.conditions).toHaveLength(1);
    expect((v.root.conditions[0] as { op: string }).op).toBe('gt');
  });

  it('rejects between without 2-element array', () => {
    const state: FilterState = {
      root: {
        id: 'r',
        combinator: 'AND',
        conditions: [{ id: '1', field: 'age', op: 'between', value: 5 }],
      },
    };
    expect(validateState(state, fields).root.conditions).toHaveLength(0);
  });

  /** Groups inside each other, with a condition on each level. */
  const nest = (levels: number): FilterGroup => ({
    id: `g${levels}`,
    combinator: levels % 2 ? 'AND' : 'OR',
    conditions: [
      { id: `c${levels}`, field: 'name', op: 'eq', value: String(levels) },
      ...(levels > 1 ? [nest(levels - 1)] : []),
    ],
  });
  const depthOf = (group: FilterGroup): number =>
    1 + Math.max(0, ...group.conditions.map((node) => (isGroup(node) ? depthOf(node) : 0)));

  it('keeps the logic of groups inside groups', () => {
    const root = nest(4);
    expect(validateState({ root }, fields)).toEqual({ root });
  });

  it(`flattens groups deeper than depth ${MAX_NESTING_DEPTH}`, () => {
    const { root } = validateState({ root: nest(MAX_NESTING_DEPTH + 1) }, fields);
    expect(depthOf(root)).toBe(MAX_NESTING_DEPTH);
    expect(countActiveConditions({ root })).toBe(MAX_NESTING_DEPTH + 1);
  });

  it('returns empty root for null state', () => {
    const v = validateState(null as unknown as FilterState, fields);
    expect(v.root.conditions).toHaveLength(0);
  });
});

describe('helpers', () => {
  it('isStateEmpty', () => {
    expect(isStateEmpty(null)).toBe(true);
    expect(isStateEmpty({ root: { id: 'r', combinator: 'AND', conditions: [] } })).toBe(true);
    expect(
      isStateEmpty({
        root: {
          id: 'r',
          combinator: 'AND',
          conditions: [{ id: '1', field: 'name', op: 'eq', value: 'a' }],
        },
      }),
    ).toBe(false);
  });

  it('countActiveConditions walks nested groups', () => {
    const s: FilterState = {
      root: {
        id: 'r',
        combinator: 'AND',
        conditions: [
          { id: '1', field: 'name', op: 'eq', value: 'a' },
          {
            id: 'g',
            combinator: 'OR',
            conditions: [
              { id: '2', field: 'name', op: 'eq', value: 'b' },
              { id: '3', field: 'age', op: 'gt', value: 1 },
            ],
          },
        ],
      },
    };
    expect(countActiveConditions(s)).toBe(3);
  });
});

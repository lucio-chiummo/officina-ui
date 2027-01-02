import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { FilterCondition } from '../filters-core';

import { FacetedFilter } from './FacetedFilter';
import { FilterBar } from './FilterBar';
import { FilterBuilder } from './FilterBuilder';
import { FilterChips } from './FilterChips';
import { FiltersProvider } from './FiltersContext';
import { RangeFilter } from './RangeFilter';
import { useFilters } from './useFilters';

const fields = [{ id: 'name', label: 'Name', type: 'string' as const }];

it('FacetedFilter says which options are on', async () => {
  const options = [
    { value: 'a', label: 'Live' },
    { value: 'b', label: 'Draft' },
  ];
  render(<FacetedFilter label="Status" options={options} value={['a']} onChange={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: /Status/ }));
  expect(screen.getByRole('button', { name: 'Live' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Draft' })).toHaveAttribute('aria-pressed', 'false');
});

it('RangeFilter names its controls', () => {
  render(<RangeFilter inline label="Price" value={[2, 8]} onChange={vi.fn()} min={0} max={10} />);
  expect(screen.getByRole('group', { name: 'Price' })).toBeInTheDocument();
  expect(screen.getByRole('slider', { name: 'Range minimum' })).toHaveAttribute(
    'aria-valuenow',
    '2',
  );
  expect(screen.getByRole('slider', { name: 'Range maximum' })).toHaveAttribute(
    'aria-valuenow',
    '8',
  );
  expect(screen.getByLabelText('Price from')).toHaveValue(2);
  expect(screen.getByLabelText('Price to')).toHaveValue(8);
});

function Chips() {
  const [names, setNames] = useState(['One', 'Two', 'Three']);
  return (
    <section>
      <FilterChips
        chips={names.map((name) => ({
          id: name,
          label: name,
          onRemove: () => setNames(names.filter((other) => other !== name)),
        }))}
        onClearAll={() => setNames([])}
      />
      <button type="button">After</button>
    </section>
  );
}

it('FilterChips keeps the focus near when a chip goes', async () => {
  render(<Chips />);
  await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Two' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Remove filter: Three' })).toHaveFocus(),
  );
  // Not "Clear all" after it, where a second Enter would remove the rest.
  await userEvent.click(screen.getByRole('button', { name: 'Remove filter: Three' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Remove filter: One' })).toHaveFocus(),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'After' })).toHaveFocus());
});

it('FilterBuilder keeps the focus near when a condition goes', async () => {
  function Example() {
    const [conditions, setConditions] = useState<FilterCondition[]>(
      ['1', '2'].map((id) => ({ id, field: 'name', op: 'contains', value: id })),
    );
    return (
      <div>
        <button type="button">Add</button>
        {conditions.map((condition) => (
          <FilterBuilder
            key={condition.id}
            condition={condition}
            fields={fields}
            onChange={vi.fn()}
            onRemove={(id) => setConditions(conditions.filter((other) => other.id !== id))}
          />
        ))}
      </div>
    );
  }
  render(<Example />);
  const remove = () => screen.getAllByRole('button', { name: 'Remove filter: Name' });
  await userEvent.click(remove()[1]);
  await waitFor(() => expect(remove()).toHaveLength(1));
  await waitFor(() => expect(remove()[0]).toHaveFocus());
  await userEvent.click(remove()[0]);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus());
});

it('FilterBar keeps the focus when all filters go', async () => {
  function Example() {
    const filters = useFilters({ fields, mode: 'client' });
    return (
      <FiltersProvider value={filters}>
        <FilterBar />
        <button
          type="button"
          onClick={() =>
            filters.setState({
              root: {
                id: 'root',
                combinator: 'AND',
                conditions: [{ id: '1', field: 'name', op: 'contains', value: 'x' }],
              },
            })
          }
        >
          Fill
        </button>
      </FiltersProvider>
    );
  }
  render(<Example />);
  await userEvent.click(screen.getByRole('button', { name: 'Fill' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Clear all' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add filter' })).toHaveFocus());
});

it('FilterBuilder names every control of a condition', () => {
  const choices = [
    {
      id: 'plan',
      label: 'Plan',
      type: 'enum' as const,
      options: [{ value: 'pro', label: 'Pro' }],
    },
    { id: 'tags', label: 'Tags', type: 'string' as const, operators: ['in' as const] },
    { id: 'day', label: 'Day', type: 'date' as const },
  ];
  const show = (condition: Omit<FilterCondition, 'id'>) => (
    <FilterBuilder
      condition={{ id: 'c', ...condition }}
      fields={choices}
      onChange={vi.fn()}
      onRemove={vi.fn()}
    />
  );
  const { rerender } = render(show({ field: 'plan', op: 'eq', value: 'pro' }));
  const names = () => screen.getAllByRole('combobox').map((box) => box.getAttribute('aria-label'));
  expect(names()).toEqual(['Field', 'Operator', 'Plan value']);
  rerender(show({ field: 'tags', op: 'in', value: [] }));
  expect(screen.getByLabelText('Tags value')).toBeInTheDocument();
  rerender(show({ field: 'day', op: 'relative', value: '7d' }));
  expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'false');
});

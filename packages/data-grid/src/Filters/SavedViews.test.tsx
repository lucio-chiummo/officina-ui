import { de } from '@officina/ui/messages/de';
import { OfficinaProvider } from '@officina/ui/officina-provider';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FilterFieldDef } from '../filters-core';

import { FilterBar } from './FilterBar';
import { FiltersProvider } from './FiltersContext';
import { SavedViews } from './SavedViews';
import { useFilters } from './useFilters';

type Row = { name: string; plan: 'free' | 'pro' };

const fields: FilterFieldDef<Row>[] = [
  { id: 'name', label: 'Name', type: 'string' },
  {
    id: 'plan',
    label: 'Plan',
    type: 'enum',
    options: [
      { label: 'Free', value: 'free' },
      { label: 'Pro', value: 'pro' },
    ],
  },
];

function SavedViewsHarness({ onShare }: { onShare?: (url: string) => void }) {
  const filters = useFilters<Row>({ fields, mode: 'client', urlKey: 'f' });
  return (
    <FiltersProvider value={filters}>
      <SavedViews urlKey="f" {...(onShare ? { onShare } : {})} />
      <FilterBar />
    </FiltersProvider>
  );
}

async function addNameFilter(value: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: /add filter/i }));
  await user.click(screen.getByRole('button', { name: 'Name' }));
  await user.type(screen.getByLabelText('Name value'), value);
  await user.keyboard('{Escape}');
  return user;
}

describe('SavedViews', () => {
  afterEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
  });

  it('asks for the name in the language of the provider', async () => {
    const prompt = vi.spyOn(window, 'prompt').mockReturnValue(null);
    render(
      <OfficinaProvider messages={de}>
        <SavedViewsHarness />
      </OfficinaProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Speichern unter …' }));
    expect(prompt).toHaveBeenCalledWith('Ansicht speichern unter', 'Ansicht 1');
  });

  it('saves pinned views to scoped localStorage and restores them from tabs', async () => {
    const user = await addNameFilterWithHarness('ali');
    vi.spyOn(window, 'prompt').mockReturnValue('Ali accounts');

    await user.click(screen.getByRole('button', { name: /save as/i }));

    const raw = localStorage.getItem('officina.filters.views.f');
    expect(raw).toContain('Ali accounts');
    expect(screen.getByRole('button', { name: 'Ali accounts', pressed: true })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear all/i }));
    expect(screen.queryByRole('button', { name: /remove filter: name contains ali/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Ali accounts' }));
    expect(
      screen.getByRole('button', { name: /remove filter: name contains ali/i }),
    ).toBeInTheDocument();
  });

  it('copies a share URL with the filter url key', async () => {
    const onShare = vi.fn();

    await addNameFilterWithHarness('pro', onShare);
    fireEvent.click(screen.getByRole('button', { name: /share view/i }));

    await waitFor(() => {
      expect(onShare).toHaveBeenCalledWith(expect.stringContaining('f='));
    });
  });

  it('SavedViews reuses existing filters instead of duplicating', () => {
    const onChange = vi.fn();
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const setItem = vi.spyOn(window.localStorage.__proto__, 'setItem');
    localStorage.setItem(
      'sv-test',
      JSON.stringify([{ id: 'one', label: 'Save 1', filters: { a: 1 } }]),
    );

    render(
      <SavedViews
        storageKey="sv-test"
        value={null}
        onChange={onChange}
        currentFilters={{ a: 1 }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onChange).toHaveBeenCalledWith({ id: 'one', label: 'Save 1', filters: { a: 1 } });
    expect(setItem).not.toHaveBeenCalledWith('sv-test', expect.stringContaining('Save 2'));
    expect(replaceState).not.toHaveBeenCalled();
  });
});

async function addNameFilterWithHarness(value: string, onShare?: (url: string) => void) {
  render(<SavedViewsHarness {...(onShare ? { onShare } : {})} />);
  return addNameFilter(value);
}

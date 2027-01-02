import { de } from '@officina/ui/messages/de';
import { OfficinaProvider } from '@officina/ui/officina-provider';
import { toast } from '@officina/ui/toast';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FilterFieldDef, SavedView } from '../filters-core';

import { FilterBar } from './FilterBar';
import { FiltersProvider } from './FiltersContext';
import { SavedViews, type SavedViewsStorage } from './SavedViews';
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

describe('SavedViews with a storage of the app', () => {
  const stored = { id: '1', name: 'Mine', state: [], pinned: true } as unknown as SavedView;
  function Harness({ storage }: { storage: SavedViewsStorage }) {
    const filters = useFilters<Row>({ fields, mode: 'client', urlKey: 'f' });
    return (
      <FiltersProvider value={filters}>
        <SavedViews urlKey="f" storage={storage} />
      </FiltersProvider>
    );
  }
  const saveAs = () => screen.getByRole('button', { name: /save as/i });
  afterEach(() => vi.restoreAllMocks());

  it('cannot save before the stored views are there, which it would replace', async () => {
    let answer: (views: SavedView[]) => void = () => {};
    const storage = {
      load: () => new Promise<SavedView[]>((resolve) => (answer = resolve)),
      save: vi.fn(() => Promise.resolve()),
    };
    vi.spyOn(window, 'prompt').mockReturnValue('New');
    render(<Harness storage={storage} />);
    expect(saveAs()).toBeDisabled();
    answer([stored]);
    await waitFor(() => expect(saveAs()).toBeEnabled());
    await userEvent.click(saveAs());
    expect(storage.save).toHaveBeenCalledWith([stored, expect.objectContaining({ name: 'New' })]);
  });

  it('says when loading or saving fails', async () => {
    const error = vi.spyOn(toast, 'error').mockReturnValue('');
    const fail = () => Promise.reject(new Error('offline'));
    const { unmount } = render(<Harness storage={{ load: fail, save: fail }} />);
    await waitFor(() => expect(error).toHaveBeenCalledWith('Could not load the saved views'));
    expect(saveAs()).toBeDisabled();
    unmount();
    vi.spyOn(window, 'prompt').mockReturnValue('New');
    render(<Harness storage={{ load: () => Promise.resolve([]), save: fail }} />);
    await waitFor(() => expect(saveAs()).toBeEnabled());
    await userEvent.click(saveAs());
    await waitFor(() => expect(error).toHaveBeenCalledWith('Could not save the view'));
  });
});

it('SavedViews with a storageKey works when the browser blocks storage', async () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  render(<SavedViews storageKey="k" value={null} onChange={() => {}} currentFilters={{ a: 1 }} />);
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await userEvent.click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: 'Save 1' })).toBeInTheDocument();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
});

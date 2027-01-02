import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { AsyncSelect } from './AsyncSelect';
import { DropDownTree } from './DropDownTree';
import { MaskedInput } from './MaskedInput';
import { Pagination } from './Pagination';
import { DateTimePicker } from './TimePicker';
import { Wizard, type WizardStep } from './Wizard';

function Phone() {
  const [value, setValue] = useState('(123) 456-7890');
  return <MaskedInput label="Phone" mask="(999) 999-9999" value={value} onChange={setValue} />;
}

it('MaskedInput keeps the caret where the person corrects the text', async () => {
  const user = userEvent.setup();
  render(<Phone />);
  const field = screen.getByLabelText<HTMLInputElement>('Phone');
  await user.type(field, '{Backspace}', { initialSelectionStart: 3, initialSelectionEnd: 3 });
  expect(field).toHaveValue('(134) 567-890');
  expect(field.selectionStart).toBe(2);
  await user.keyboard('2');
  expect(field).toHaveValue('(123) 456-7890');
  expect(field.selectionStart).toBe(3);
  await user.keyboard('{Backspace}x');
  expect(field).toHaveValue('(134) 567-890');
  expect(field.selectionStart).toBe(2);
});

it('DateTimePicker takes the props of a field', () => {
  const onChange = vi.fn();
  render(
    <DateTimePicker
      value={new Date(2026, 0, 5, 9, 30)}
      onChange={onChange}
      label="Starts"
      id="starts"
      aria-describedby="hint"
      disabled
    />,
  );
  const date = screen.getByRole('button', { name: /^Starts/ });
  expect(date).toHaveAttribute('id', 'starts');
  expect(date).toHaveAttribute('aria-describedby', 'hint');
  expect(date).toBeDisabled();
  expect(screen.getByRole('button', { name: /09:30/ })).toBeDisabled();
});

it('Wizard goes to a step that the check of the last one added', async () => {
  const onComplete = vi.fn();
  function Order() {
    const [isCompany, setCompany] = useState(false);
    const steps: WizardStep[] = [
      {
        id: 'who',
        label: 'Who',
        content: 'Who are you?',
        onNext: () => {
          setCompany(true);
          return Promise.resolve(true);
        },
      },
      ...(isCompany ? [{ id: 'tax', label: 'Tax', content: 'Tax number' }] : []),
    ];
    return <Wizard steps={steps} onComplete={onComplete} />;
  }
  render(<Order />);
  await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
  expect(await screen.findByText('Tax number')).toBeInTheDocument();
  expect(onComplete).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
  expect(onComplete).toHaveBeenCalledTimes(1);
});

it('Wizard shows the last step that is left when the open one goes away', async () => {
  const steps = ['One', 'Two'].map((label) => ({ id: label, label, content: `${label} content` }));
  const { rerender } = render(<Wizard steps={steps} />);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  rerender(<Wizard steps={steps.slice(0, 1)} />);
  expect(screen.getByText('One content')).toBeInTheDocument();
});

it('Pagination shows a page instead of dots that would hide only that one', () => {
  const pages = (page: number) => {
    const { unmount } = render(<Pagination page={page} totalPages={10} onPageChange={() => {}} />);
    const shown = screen
      .getAllByRole('button')
      .slice(1, -1)
      .map((button) => button.textContent);
    unmount();
    return shown.join(' ');
  };
  expect(pages(4)).toBe('1 2 3 4 5 10');
  expect(pages(5)).toBe('1 4 5 6 10');
  expect(pages(7)).toBe('1 6 7 8 9 10');
});

it('AsyncSelect searches once the person stops typing, and says when it fails', async () => {
  const search = vi.fn(() => Promise.reject(new Error('offline')));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <AsyncSelect
        aria-label="Person"
        value={null}
        onChange={() => {}}
        queryKey={(query) => ['people', query]}
        queryFn={search}
      />
    </QueryClientProvider>,
  );
  await userEvent.type(screen.getByRole('combobox'), 'ada');
  expect(await screen.findByText('The search failed. Try again.')).toBeInTheDocument();
  expect(search.mock.calls).toEqual([['ada']]);
});

it('DropDownTree says what is chosen, and opens where it is', async () => {
  const nodes = [
    { id: 'eu', label: 'Europe', children: [{ id: 'it', label: 'Italy' }] },
    { id: 'as', label: 'Asia' },
  ];
  const tree = { nodes, label: 'Region', onChange: () => {} };
  const { rerender } = render(<DropDownTree {...tree} value="it" aria-describedby="hint" />);
  const button = screen.getByRole('button', { name: 'Region Italy' });
  expect(button).toHaveAttribute('aria-describedby', 'hint');
  await userEvent.click(button);
  const chosen = await screen.findByRole('treeitem', { name: 'Italy' });
  expect(chosen).toHaveAttribute('aria-selected', 'true');
  await waitFor(() => expect(chosen).toHaveFocus());
  rerender(<DropDownTree {...tree} value={undefined} disabled />);
  expect(document.querySelector('[aria-haspopup]')).toBeDisabled();
});

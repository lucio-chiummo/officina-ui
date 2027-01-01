import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AvatarStack } from './Avatar';
import { Barcode } from './Barcode';
import { Carousel } from './Carousel';
import { Combobox } from './Combobox';
import { List, ListDivider, ListItem } from './List';
import { MentionInput } from './MentionInput';
import { NumberInput } from './NumberInput';
import { PhoneInput } from './PhoneInput';
import { Rating } from './Rating';
import { Stepper } from './Stepper';

// Each of these was found by scripts/check-a11y.mjs.
describe('fixes from the accessibility scan', () => {
  it('names each Stepper step by its label, done steps included', () => {
    render(
      <Stepper
        current={1}
        steps={[{ label: 'Account' }, { label: 'Team' }, { label: 'Done' }]}
        onStepClick={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-current', 'step');
  });

  it('keeps Rating stars out of the accessibility tree: the slider carries the value', () => {
    render(<Rating value={3} onChange={() => {}} label="Score" />);
    expect(screen.getByRole('slider', { name: 'Score' })).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('keeps a List a list of items, dividers included', () => {
    render(
      <List>
        <ListItem>One</ListItem>
        <ListDivider />
        <ListItem>Two</ListItem>
      </List>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('marks the current carousel dot', () => {
    render(
      <Carousel>
        <div>One</div>
        <div>Two</div>
      </Carousel>,
    );
    expect(screen.getByRole('button', { name: 'Go to slide 1' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('lets Combobox, MentionInput and PhoneInput be named', () => {
    render(
      <>
        <Combobox options={[]} value={null} onChange={() => {}} aria-label="Status" />
        <MentionInput value="" onChange={() => {}} options={[]} aria-label="Comment" />
        <PhoneInput value="" onChange={() => {}} aria-label="Phone number" />
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Phone number' })).toBeInTheDocument();
  });

  it('leaves the NumberInput steppers to the pointer: the spinbutton takes the keys', () => {
    render(<NumberInput value={1} onChange={() => {}} ariaLabel="Seats" />);
    expect(screen.getByRole('spinbutton', { name: 'Seats' })).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('shows the AvatarStack overflow count in muted text, not white', () => {
    const { container } = render(
      <AvatarStack max={1} avatars={[{ name: 'Ada Lovelace' }, { name: 'Grace Hopper' }]} />,
    );
    const counter = [...container.querySelectorAll('span')].find((el) => el.textContent === '+1');
    expect(counter?.className).toContain('oui:text-[var(--color-fg-muted)]');
    expect(counter?.className).not.toContain('oui:text-white');
  });

  it('draws barcodes black on white in every theme', () => {
    const { container } = render(<Barcode value="SKU-1" />);
    expect((container.firstChild as HTMLElement).className).toContain('oui:bg-white');
  });
});

/**
 * Every control a keyboard user can reach must show where focus is (WCAG 2.4.7).
 *
 * Components that delegate to Button/IconButton or Headless UI inherit an
 * indicator. The ones here render a raw <button> and have to opt in, and a
 * component that forgets is invisible to keyboard navigation without any test
 * or type error failing.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Alert } from './Alert';
import { Banner } from './Banner';
import { Chip } from './Chip';
import { Combobox } from './Combobox';
import { Pagination } from './Pagination';
import { StatusLabel } from './StatusLabel';
import { Stepper } from './Stepper';
import { Tabs } from './Tabs';
import { TreeView } from './TreeView';
import { Wizard } from './Wizard';

/** Matches the ring the library uses for keyboard focus. */
const FOCUS_INDICATOR = /focus-visible:(ring|outline)|data-\[focus\]:ring/;

function expectFocusIndicator(button: HTMLElement) {
  expect(button.className).toMatch(FOCUS_INDICATOR);
}

describe('keyboard focus indicators', () => {
  it('Pagination page buttons', () => {
    render(<Pagination page={2} totalPages={5} onPageChange={() => undefined} />);
    for (const button of screen.getAllByRole('button')) expectFocusIndicator(button);
  });

  it('Alert dismiss button', () => {
    render(
      <Alert title="Heads up" dismissible>
        Body
      </Alert>,
    );
    expectFocusIndicator(screen.getByRole('button'));
  });

  it('Banner dismiss button', () => {
    render(<Banner onDismiss={() => undefined}>Notice</Banner>);
    expectFocusIndicator(screen.getByRole('button'));
  });

  it('Chip remove button', () => {
    render(<Chip label="Draft" onRemove={() => undefined} />);
    expectFocusIndicator(screen.getByRole('button'));
  });

  it('Wizard navigation buttons', () => {
    render(
      <Wizard
        steps={[
          { id: 'one', title: 'One', content: <p>1</p> },
          { id: 'two', title: 'Two', content: <p>2</p> },
        ]}
      />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) expectFocusIndicator(button);
  });

  it('Stepper clickable steps', () => {
    render(
      <Stepper
        steps={[
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' },
        ]}
        current={1}
        onStepClick={() => undefined}
      />,
    );
    for (const button of screen.getAllByRole('button')) expectFocusIndicator(button);
  });

  it('TreeView nodes', () => {
    render(<TreeView nodes={[{ id: 'root', label: 'Root', children: [] }]} />);
    for (const button of screen.getAllByRole('treeitem')) expectFocusIndicator(button);
  });

  it('Tabs panel, which Tab reaches too', () => {
    render(<Tabs items={[{ label: 'Overview', content: <p>Text</p> }]} />);
    expectFocusIndicator(screen.getByRole('tabpanel'));
  });

  it('Combobox option that the arrow keys point at', () => {
    render(
      <Combobox
        aria-label="Status"
        options={[
          { value: 'draft', label: 'Draft' },
          { value: 'live', label: 'Live' },
        ]}
        value={null}
        onChange={() => undefined}
      />,
    );
    const field = screen.getByRole('combobox');
    fireEvent.focus(field);
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    const active = document.getElementById(field.getAttribute('aria-activedescendant')!)!;
    // A background alone is too faint, and contrast themes remove it.
    expect(active.className).toMatch(/outline-\[var\(--color-accent\)\]/);
    expect(screen.getByRole('option', { name: 'Live' }).className).not.toMatch(/outline-\[/);
  });
});

describe('moving status', () => {
  it('StatusLabel stops pulsing, and does not start for people who ask for less motion', () => {
    const { container } = render(<StatusLabel pulse>Live</StatusLabel>);
    const ring = container.querySelector('[class*="animate-ping"]')!;
    expect(ring.className).toContain('oui:[animation-iteration-count:4]');
    expect(ring.className).toContain('oui:motion-reduce:animate-none');
  });
});

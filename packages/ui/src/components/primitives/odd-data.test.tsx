import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ActionSheet } from './ActionSheet';
import { CircularProgress } from './CircularProgress';
import { ContextMenu } from './ContextMenu';
import { DatePicker, DateRangePicker, MultiViewCalendar } from './DatePicker';
import { Dropdown } from './Dropdown';
import { GanttChart } from './GanttChart';
import { Gauge } from './Gauge';
import { RowActions } from './Menu';
import { Meter } from './Meter';
import { NavigationMenu } from './NavigationMenu';
import { NumberInput } from './NumberInput';
import { Progress } from './Progress';
import { QRCode } from './QRCode';
import { Sparkline } from './Sparkline';
import { SpeedDial } from './SpeedDial';
import { DateTimePicker, DateTimeRangePicker } from './TimePicker';

const noop = vi.fn();
const invalid = new Date('');
const june = (day: number) => new Date(2026, 5, day);

it('takes an invalid date for no date', async () => {
  render(
    <form aria-label="Dates">
      <DatePicker name="day" label="Day" value={invalid} onChange={noop} />
      <DatePicker mode="range" label="Days" value={{ from: invalid }} onChange={noop} />
      <DateRangePicker value={{ from: june(1), to: invalid }} onChange={noop} />
      <DateTimePicker name="time" label="Moment" value={invalid} onChange={noop} />
      <DateTimeRangePicker value={{ from: invalid, to: invalid }} onChange={noop} />
      <MultiViewCalendar value={invalid} onChange={noop} />
    </form>,
  );
  const form = new FormData(screen.getByRole('form'));
  expect([form.get('day'), form.get('time')]).toEqual(['', '']);
  expect(screen.getByRole('button', { name: 'Jun 1, 2026' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: /^Day / }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

it('GanttChart leaves out the bar of an item without dates, and copes with an early end', () => {
  const { container } = render(
    <GanttChart
      items={[
        { id: '1', label: 'Plan', start: june(10), end: june(1) },
        { id: '2', label: 'Later', start: invalid, end: invalid },
      ]}
    />,
  );
  expect(container).toHaveTextContent('Jun 10 - 1 day');
  const bars = container.querySelectorAll<HTMLElement>('[style]');
  expect([...bars].map((bar) => bar.style.width)).toEqual(['100%']);
  expect(screen.getByText('Later')).toBeInTheDocument();
});

it('shows 0 of 0 as nothing', () => {
  const { container } = render(
    <>
      <Progress value={0 / 0} showValue />
      <CircularProgress value={NaN} label="Ring" />
      <Gauge value={NaN} />
      <Meter value={NaN} aria-label="Space" />
      <Meter segments={[{ value: NaN, label: 'Files' }]} aria-label="Parts" />
      <NumberInput value={NaN} onChange={noop} ariaLabel="Amount" />
    </>,
  );
  expect(container.innerHTML).not.toContain('NaN');
  expect(screen.getByRole('spinbutton')).toHaveValue(null);
});

it('Sparkline draws the values around a missing one', () => {
  const { container, rerender } = render(<Sparkline data={[NaN, 1, NaN, 3]} fill />);
  const [area, line] = [...container.querySelectorAll('path')].map((path) =>
    path.getAttribute('d'),
  );
  expect(line).toBe('M40.7,30.0 L118.0,2.0');
  expect(area).toBe('M40.7,30.0 L118.0,2.0 L118.0,30 L40.7,30 Z');
  rerender(<Sparkline data={[NaN, 4]} variant="bars" />);
  expect(container.innerHTML).not.toContain('NaN');
  rerender(<Sparkline data={[NaN]} />);
  expect(container).toBeEmptyDOMElement();
});

it('QRCode says when the text does not fit', () => {
  const { rerender } = render(<QRCode value={'ä'.repeat(1476)} />);
  expect(screen.getByRole('img')).toBeInTheDocument();
  rerender(<QRCode value={'ä'.repeat(1477)} />);
  expect(screen.getByText('Too long for a QR code')).toBeInTheDocument();
  rerender(<QRCode value={'1'.repeat(7089)} />);
  expect(screen.getByRole('img')).toBeInTheDocument();
  rerender(<QRCode value={'A'.repeat(4296)} />);
  expect(screen.getByRole('img')).toBeInTheDocument();
  rerender(<QRCode value={'A'.repeat(4297)} />);
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

it('Dropdown makes a button of a text', async () => {
  // jsdom lays nothing out, and Headless UI closes a menu that has no size.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
  const onClick = vi.fn();
  render(<Dropdown trigger="Options" sections={[{ items: [{ label: 'Copy', onClick }] }]} />);
  await userEvent.click(screen.getByRole('button', { name: 'Options' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Copy' }));
  expect(onClick).toHaveBeenCalledOnce();
});

it('lists can have two entries with the same label', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(noop);
  const twice = [1, 2].map(() => ({ label: 'Ada', onClick: noop, onSelect: noop, icon: null }));
  const range = { from: june(1), to: june(2) };
  const { baseElement } = render(
    <>
      <SpeedDial actions={twice} />
      <RowActions actions={twice} />
      <NavigationMenu items={twice.map(({ label }) => ({ label, href: '#' }))} />
      <DateRangePicker
        inline
        value={range}
        onChange={noop}
        presets={twice.map(({ label }) => ({ label, range }))}
      />
      <ContextMenu items={twice}>
        <p>Page</p>
      </ContextMenu>
      <ActionSheet open onClose={noop} actions={twice} />
    </>,
  );
  fireEvent.contextMenu(screen.getByText('Page'));
  expect(baseElement).toHaveTextContent('Ada');
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});

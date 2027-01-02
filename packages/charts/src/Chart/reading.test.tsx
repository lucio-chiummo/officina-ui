import { OfficinaProvider } from '@officina/ui/officina-provider';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { CandlestickChart, GaugeChart, LineChart, TreemapChart } from './Chart';
import { echarts } from './echarts-init';

type Option = {
  legend: object;
  series: {
    name?: string;

    data: { value: number }[];
    nodeClick?: unknown;
  }[];
  yAxis: object[];
};
const latest = vi.hoisted((): { option?: unknown } => ({}));
vi.mock('echarts-for-react/lib/core', () => ({
  default: ({ option }: { option: unknown }) => {
    latest.option = option;
    return <i data-testid="canvas" />;
  },
}));

const optionOf = async (chart: React.ReactElement) => {
  const { unmount, container } = render(chart);
  await screen.findByTestId('canvas');
  const text = container.textContent;
  unmount();
  return { option: latest.option as Option, text };
};
const draw = (option: object) => {
  const chart = echarts.init(document.createElement('div'), null, { width: 400, height: 300 });
  chart.setOption({ ...option, animation: false });
  return chart;
};

const days = [1, 2, 3].map((day) => ({
  date: `2026-01-0${day}`,
  open: 10,
  close: 12,
  low: 9,
  high: 13,
  volume: 1000 * day,
}));

it('draws a bar for the smallest volume', async () => {
  const { option } = await optionOf(<CandlestickChart data={days} showVolume />);
  const chart = draw(option);
  // Bars have their full height only when the axis starts at zero.
  type Axis = { axis: { scale: { getExtent: () => [number, number] } } };
  const model = chart as unknown as {
    getModel: () => { getComponent: (type: string, index: number) => Axis };
  };
  expect(model.getModel().getComponent('yAxis', 1).axis.scale.getExtent()[0]).toBe(0);
  chart.dispose();
});

it('names the values of a candle in the language of the page', async () => {
  const text = {
    date: 'Datum',
    open: 'Eröffnung',
    close: 'Schluss',
    low: 'Tief',
    high: 'Hoch',
    volume: 'Volumen',
  };
  const { option } = await optionOf(
    <OfficinaProvider messages={{ chart: text }}>
      <CandlestickChart data={days} showVolume />
    </OfficinaProvider>,
  );
  const chart = draw(option);
  // What the tooltip lists, as ECharts reads the option.
  type Data = {
    mapDimensionsAll: (use: string) => string[];
    getDimensionInfo: (name: string) => { displayName: string };
    get: (name: string, index: number) => number;
  };
  const model = chart as unknown as {
    getModel: () => { getSeriesByIndex: (index: number) => { getData: () => Data } };
  };
  const candles = model.getModel().getSeriesByIndex(0).getData();
  const shown = candles
    .mapDimensionsAll('tooltip')
    .map((name) => [candles.getDimensionInfo(name).displayName, candles.get(name, 0)]);
  expect(shown).toEqual([
    [text.open, 10],
    [text.close, 12],
    [text.low, 9],
    [text.high, 13],
  ]);
  chart.dispose();
  expect(option.series[1]?.name).toBe(text.volume);
});

it('keeps a long legend in one row', async () => {
  const series = Array.from({ length: 20 }, (_, i) => ({ dataKey: `s${i}`, name: `Series ${i}` }));
  const { option } = await optionOf(<LineChart data={[{ m: 'Jan' }]} xKey="m" series={series} />);
  expect(option.legend).toMatchObject({ type: 'scroll', bottom: 0 });
});

it('does not move a treemap out of view on a click', async () => {
  const { option } = await optionOf(<TreemapChart data={[{ name: 'A', value: 1 }]} />);
  expect(option.series[0]?.nodeClick).toBe(false);
});

it.each([
  [{ value: 100 / 3 }, 33.33],
  [{ value: 0.01 / 3, max: 0.01 }, 0.003333],
  [{ value: 42 }, 42],
  [{ value: 1234.5, max: 100_000 }, 1234.5],
])('shows a gauge value with digits that fit: %j', async (props, shown) => {
  const { option, text } = await optionOf(<GaugeChart {...props} />);
  expect(option.series[0]?.data[0]?.value).toBe(shown);
  expect(text).toContain(`${shown} / `);
});

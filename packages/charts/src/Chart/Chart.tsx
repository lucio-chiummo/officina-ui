import type { EChartsType } from 'echarts/core';

import { chartText, cn, interopDefault, useMessages } from '@officina/ui/internal';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';

import { echarts } from './echarts-init';
import {
  colorWithAlpha,
  useChartTheme,
  sharedTooltip,
  sharedLegend,
  sharedCartesianAxes,
} from './theme';

type Datum = Record<string, string | number>;

export interface ChartSeries {
  dataKey: string;
  name?: string;
  color?: string;
}

/** Shared by all charts. */
export interface ChartNameProps {
  /** What the chart shows, for screen readers, such as "Revenue by month". Defaults to its type. */
  'aria-label'?: string;
}

export interface CartesianChartProps extends ChartNameProps {
  /** Row data; each object holds the x value and every series value. */
  data: Datum[];
  /** Key in each datum used for the x axis. */
  xKey: string;
  /** Series to plot, each mapping a data key to a label/colour. */
  series: ChartSeries[];
  /** Chart height in pixels. */
  height?: number;
  /** Show the series legend. */
  showLegend?: boolean;
  className?: string;
}

export interface PieChartProps extends ChartNameProps {
  /** Slice data. */
  data: Datum[];
  /** Key in each datum used for the slice label. */
  nameKey: string;
  /** Key in each datum used for the slice value. */
  valueKey: string;
  /** Chart height in pixels. */
  height?: number;
  /** Render as a donut (hollow centre) instead of a full pie. */
  donut?: boolean;
  className?: string;
}

export interface RadarChartProps extends ChartNameProps {
  /** Axis labels around the radar. */
  categories: string[];
  /** Series, each a value per category with an optional colour. */
  series: { name: string; data: number[]; color?: string }[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface GaugeChartProps extends ChartNameProps {
  /** Current value to display. */
  value: number;
  /** Lower bound of the scale. Defaults to 0. */
  min?: number;
  /** Upper bound of the scale. Defaults to 100. */
  max?: number;
  /** Caption shown with the value. */
  label?: string;
  /** Fill colour of the gauge arc. */
  color?: string;
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface HeatmapChartProps extends ChartNameProps {
  /** Cells as [xIndex, yIndex, value] tuples. */
  data: [number, number, number][];
  /** Column labels along the x axis. */
  xLabels: string[];
  /** Row labels along the y axis. */
  yLabels: string[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface ScatterChartProps extends ChartNameProps {
  /** Points, each with x/y and optional name and bubble size. */
  data: { x: number; y: number; name?: string; size?: number }[];
  /** Axis title for x. */
  xLabel?: string;
  /** Axis title for y. */
  yLabel?: string;
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface FunnelChartProps extends ChartNameProps {
  /** Stages from widest to narrowest. */
  data: { name: string; value: number }[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface TreemapChartProps extends ChartNameProps {
  /** Hierarchical nodes; size is proportional to `value`. */
  data: { name: string; value: number; children?: TreemapNode[] }[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export interface TreemapNode {
  name: string;
  value: number;
  children?: TreemapNode[];
}

export interface WaterfallChartProps extends ChartNameProps {
  /** Steps; `type` `total` draws the whole amount from zero, `decrease` goes down even when the value has no minus sign. */
  data: { name: string; value: number; type?: 'increase' | 'decrease' | 'total' }[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

type ChartTable = {
  /** Column headers. */
  columns: ReactNode[];
  /** The first cell of each row is its header. */
  rows: ReactNode[][];
};

/** Longer tables help nobody, and every cell costs an element. */
const MAX_ROWS = 100;

/** The chart as a picture with a name, and its data in a table that only screen readers get. */
function ChartFrame({
  height = 280,
  className,
  type,
  name,
  table,
  option,
  zoomDates,
}: {
  height?: number | undefined;
  className?: string | undefined;
  type:
    | 'line'
    | 'bar'
    | 'area'
    | 'pie'
    | 'radar'
    | 'gauge'
    | 'heatmap'
    | 'scatter'
    | 'funnel'
    | 'treemap'
    | 'waterfall'
    | 'sankey'
    | 'candlestick';
  name: string | undefined;
  table: (t: typeof chartText) => ChartTable;
  option: Record<string, unknown>;
  /** The dates along the axis of a chart with a zoom slider, which ECharts gives no keys. */
  zoomDates?: string[] | false;
}) {
  const zoom = useZoom();
  const t = useMessages('chart', chartText);
  const label = name ?? t[type];
  const { columns, rows } = table(t);
  return (
    <div
      className={cn(
        'oui:relative oui:w-full oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        className,
      )}
      style={{ height }}
    >
      <div role="img" aria-label={label} className="oui:size-full">
        <EChartsCanvas option={withIds(option)} {...(zoomDates && zoom.canvasProps)} />
      </div>
      {zoomDates && zoomDates.length > 1 ? (
        <ZoomSliders dates={zoomDates} range={zoom.range} onChange={zoom.show} />
      ) : null}
      <div className="oui:sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {columns.map((column, i) => (
                // eslint-disable-next-line react/no-array-index-key -- columns have no other id
                <th key={i} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, MAX_ROWS).map((cells, i) => (
              // eslint-disable-next-line react/no-array-index-key -- rows have no other id
              <tr key={i}>
                {cells.map((cell, j) =>
                  j === 0 ? (
                    <th key="header" scope="row">
                      {cell}
                    </th>
                  ) : (
                    // eslint-disable-next-line react/no-array-index-key -- nor do cells
                    <td key={j}>{Number.isNaN(cell) ? null : cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > MAX_ROWS ? <p>{t.moreRows(rows.length - MAX_ROWS)}</p> : null}
      </div>
    </div>
  );
}

type ZoomRange = [first: number, last: number];

/** The part of the axis that the chart shows, whether the keyboard, the mouse or touch set it. */
function useZoom() {
  const chart = useRef<EChartsType | null>(null);
  const [range, setRange] = useState<ZoomRange | null>(null);
  // Kept for the life of the chart: ECharts starts again when the handlers change.
  const [canvasProps] = useState(() => ({
    onChartReady: (instance: EChartsType) => {
      chart.current = instance;
    },
    onEvents: {
      datazoom: (_event: unknown, instance: EChartsType) => {
        const { dataZoom } = instance.getOption() as {
          dataZoom?: { startValue: number; endValue: number }[];
        };
        const shown = dataZoom?.[0];
        if (shown) setRange([shown.startValue, shown.endValue]);
      },
    },
  }));
  const show = ([startValue, endValue]: ZoomRange) =>
    chart.current?.dispatchAction({ type: 'dataZoom', startValue, endValue });
  return { canvasProps, range, show };
}

/** The zoom slider for the keyboard and screen readers. It shows while it has the focus. */
function ZoomSliders({
  dates,
  range,
  onChange,
}: {
  dates: string[];
  range: ZoomRange | null;
  onChange: (range: ZoomRange) => void;
}) {
  const t = useMessages('chart', chartText);
  const max = dates.length - 1;
  const last = Math.min(range?.[1] ?? max, max);
  const first = Math.min(range?.[0] ?? 0, last);
  const slider = (label: string, value: number, change: (next: number) => void) => (
    <label className="oui:flex oui:min-w-0 oui:flex-1 oui:flex-col oui:gap-1">
      <span className="oui:truncate">
        {label}: {dates[value]}
      </span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        aria-label={label}
        aria-valuetext={dates[value]}
        onChange={(event) => change(Number(event.target.value))}
        className="oui:w-full oui:accent-[var(--color-accent)] oui:focus-visible:outline-2 oui:focus-visible:outline-offset-2 oui:focus-visible:outline-[var(--color-accent)]"
      />
    </label>
  );
  return (
    <div
      // Time runs from left to right in the chart, in every language.
      dir="ltr"
      className="oui:pointer-events-none oui:absolute oui:inset-x-4 oui:top-2 oui:flex oui:gap-4 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-2 oui:text-xs oui:text-[var(--color-fg-base)] oui:opacity-0 oui:focus-within:pointer-events-auto oui:focus-within:opacity-100"
    >
      {slider(t.firstShown, first, (next) => onChange([Math.min(next, last), last]))}
      {slider(t.lastShown, last, (next) => onChange([first, Math.max(next, first)]))}
    </div>
  );
}

/** One row for each category, one column for each series. */
const cartesianTable =
  ({ data, xKey, series }: Pick<CartesianChartProps, 'data' | 'xKey' | 'series'>) =>
  (t: typeof chartText): ChartTable => ({
    columns: [t.category, ...series.map((s) => s.name ?? s.dataKey)],
    rows: data.map((d) => [d[xKey], ...series.map((s) => d[s.dataKey])]),
  });

/** A grid, or a list of the cells when there are too many columns for one. */
function heatmapTable(
  { data, xLabels, yLabels }: Pick<HeatmapChartProps, 'data' | 'xLabels' | 'yLabels'>,
  t: typeof chartText,
): ChartTable {
  if (xLabels.length > 30) {
    return {
      columns: [t.category, t.category, t.value],
      rows: data.map(([x, y, value]) => [yLabels[y], xLabels[x], value]),
    };
  }
  const values = new Map(data.map(([x, y, value]) => [`${x},${y}`, value]));
  return {
    columns: [t.category, ...xLabels],
    rows: yLabels.map((label, y) => [label, ...xLabels.map((_, x) => values.get(`${x},${y}`))]),
  };
}

function scatterTable(
  { data, xLabel, yLabel }: Pick<ScatterChartProps, 'data' | 'xLabel' | 'yLabel'>,
  t: typeof chartText,
): ChartTable {
  const hasName = data.some((d) => d.name !== undefined);
  const hasSize = data.some((d) => d.size !== undefined);
  return {
    columns: [
      ...(hasName ? [t.name] : []),
      xLabel ?? 'X',
      yLabel ?? 'Y',
      ...(hasSize ? [t.size] : []),
    ],
    rows: data.map((d) => [...(hasName ? [d.name] : []), d.x, d.y, ...(hasSize ? [d.size] : [])]),
  };
}

const nameValueTable =
  (rows: ReactNode[][]) =>
  (t: typeof chartText): ChartTable => ({ columns: [t.name, t.value], rows });

/** Nested nodes as "Parent / Child". */
function treemapRows(nodes: TreemapNode[], path = ''): ReactNode[][] {
  return nodes.flatMap((node) => [
    [path + node.name, node.value],
    ...treemapRows(node.children ?? [], `${path}${node.name} / `),
  ]);
}

/** Parts that go away when the next option does not have them. ECharts would keep them. */
const REPLACED = ['series', 'grid', 'xAxis', 'yAxis', 'dataZoom'];

/** With an id for each of those parts, so that the ones that stay animate and keep their zoom. */
function withIds(option: Record<string, unknown>) {
  const result: Record<string, unknown> = { ...option, animation: !prefersReducedMotion() };
  for (const key of REPLACED) {
    const parts = [option[key] ?? []].flat() as object[];
    result[key] = parts.map((part, i) => ({ id: `${key}-${String(i)}`, ...part }));
  }
  return result;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const echartsStyle = { height: '100%', width: '100%' };

const ReactECharts = lazy(async () => {
  const module = await import('echarts-for-react/lib/core');
  return { default: interopDefault(module.default) };
});

function EChartsCanvas({
  option,
  ...handlers
}: { option: unknown } & Partial<ReturnType<typeof useZoom>['canvasProps']>) {
  // ECharts needs the DOM, so the server and the first client render show the
  // placeholder instead. And it needs a size: in a hidden tab it has none, and a Sankey chart
  // throws and stays empty.
  const [hasSize, setHasSize] = useState(false);
  const placeholderRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = placeholderRef.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      setHasSize(true);
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0 && entry.contentRect.height > 0) setHasSize(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const placeholder = (
    <div
      ref={placeholderRef}
      className="oui:h-full oui:w-full oui:animate-pulse oui:rounded oui:bg-[var(--color-bg-muted)]"
    />
  );
  if (!hasSize) return placeholder;

  return (
    <Suspense fallback={placeholder}>
      <ReactECharts
        echarts={echarts}
        option={option}
        replaceMerge={REPLACED}
        style={echartsStyle}
        {...handlers}
      />
    </Suspense>
  );
}

/** A function for the tooltip that stays the same. ECharts would draw the chart again for a new one. */
function useFormatter<Params>(format: (params: Params) => string) {
  const latest = useRef(format);
  useEffect(() => {
    latest.current = format;
  });
  const [formatter] = useState(() => (params: Params) => latest.current(params));
  return formatter;
}

/** The values of a line. One between two gaps has no line to either side, so it gets a dot. */
function linePoints(data: Datum[], key: string) {
  const hasValue = (datum: Datum | undefined) => {
    const value: unknown = datum?.[key];
    return value !== null && value !== undefined && value !== '' && !Number.isNaN(Number(value));
  };
  return data.map((d, i) =>
    hasValue(d) && !hasValue(data[i - 1]) && !hasValue(data[i + 1])
      ? { value: d[key], symbol: 'circle', symbolSize: 7 }
      : d[key],
  );
}

export function LineChart({
  data,
  xKey,
  series,
  height = 280,
  showLegend = true,
  className,
  'aria-label': ariaLabel,
}: CartesianChartProps) {
  const t = useChartTheme();
  const option = {
    ...sharedCartesianAxes(
      data.map((d) => String(d[xKey])),
      t,
      showLegend,
    ),
    tooltip: { trigger: 'axis', ...sharedTooltip(t) },
    legend: showLegend ? sharedLegend(t) : { show: false },
    series: series.map((s, i) => ({
      name: s.name ?? s.dataKey,
      type: 'line',
      data: linePoints(data, s.dataKey),
      smooth: true,
      symbol: 'none',
      showAllSymbol: true,
      lineStyle: { width: 2.5, color: s.color ?? t.palette[i % t.palette.length] },
      itemStyle: { color: s.color ?? t.palette[i % t.palette.length] },
    })),
  };
  return (
    <ChartFrame
      type="line"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={cartesianTable({ data, xKey, series })}
    />
  );
}

export function BarChart({
  data,
  xKey,
  series,
  height = 280,
  showLegend = true,
  className,
  'aria-label': ariaLabel,
}: CartesianChartProps) {
  const t = useChartTheme();
  const option = {
    ...sharedCartesianAxes(
      data.map((d) => String(d[xKey])),
      t,
      showLegend,
    ),
    tooltip: { trigger: 'axis', ...sharedTooltip(t) },
    legend: showLegend ? sharedLegend(t) : { show: false },
    series: series.map((s, i) => ({
      name: s.name ?? s.dataKey,
      type: 'bar',
      data: data.map((d) => d[s.dataKey]),
      barMaxWidth: 32,
      itemStyle: {
        color: s.color ?? t.palette[i % t.palette.length],
        borderRadius: [4, 4, 0, 0],
      },
    })),
  };
  return (
    <ChartFrame
      type="bar"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={cartesianTable({ data, xKey, series })}
    />
  );
}

export function AreaChart({
  data,
  xKey,
  series,
  height = 280,
  showLegend = true,
  className,
  'aria-label': ariaLabel,
}: CartesianChartProps) {
  const t = useChartTheme();
  const option = {
    ...sharedCartesianAxes(
      data.map((d) => String(d[xKey])),
      t,
      showLegend,
    ),
    tooltip: { trigger: 'axis', ...sharedTooltip(t) },
    legend: showLegend ? sharedLegend(t) : { show: false },
    series: series.map((s, i) => {
      const color = s.color ?? t.palette[i % t.palette.length];
      return {
        name: s.name ?? s.dataKey,
        type: 'line',
        data: linePoints(data, s.dataKey),
        smooth: true,
        symbol: 'none',
        showAllSymbol: true,
        lineStyle: { width: 2.5, color },
        itemStyle: { color },
        areaStyle: { opacity: 0.22, color },
      };
    }),
  };
  return (
    <ChartFrame
      type="area"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={cartesianTable({ data, xKey, series })}
    />
  );
}

export function StackedBarChart({
  data,
  xKey,
  series,
  height = 280,
  showLegend = true,
  className,
  'aria-label': ariaLabel,
}: CartesianChartProps) {
  const t = useChartTheme();
  const option = {
    ...sharedCartesianAxes(
      data.map((d) => String(d[xKey])),
      t,
      showLegend,
    ),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...sharedTooltip(t) },
    legend: showLegend ? sharedLegend(t) : { show: false },
    series: series.map((s, i) => ({
      name: s.name ?? s.dataKey,
      type: 'bar',
      stack: 'total',
      data: data.map((d) => d[s.dataKey]),
      itemStyle: { color: s.color ?? t.palette[i % t.palette.length] },
    })),
  };
  return (
    <ChartFrame
      type="bar"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={cartesianTable({ data, xKey, series })}
    />
  );
}

export function PieChart({
  data,
  nameKey,
  valueKey,
  height = 280,
  donut,
  className,
  'aria-label': ariaLabel,
}: PieChartProps) {
  const t = useChartTheme();
  const option = {
    tooltip: { trigger: 'item', ...sharedTooltip(t) },
    legend: sharedLegend(t),
    series: [
      {
        type: 'pie',
        radius: donut ? ['40%', '65%'] : '65%',
        padAngle: 2,
        center: ['50%', '46%'],
        data: data.map((d, i) => ({
          name: d[nameKey],
          value: d[valueKey],
          itemStyle: { color: t.palette[i % t.palette.length] },
        })),
        label: { show: false },
        emphasis: { scale: true, scaleSize: 4 },
      },
    ],
  };
  return (
    <ChartFrame
      type="pie"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={nameValueTable(data.map((d) => [d[nameKey], d[valueKey]]))}
    />
  );
}

export function DonutChart(props: Omit<PieChartProps, 'donut'>) {
  return <PieChart {...props} donut />;
}

export function RadarChart({
  categories,
  series,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: RadarChartProps) {
  const t = useChartTheme();
  const option = {
    tooltip: sharedTooltip(t),
    legend: sharedLegend(t),
    radar: {
      indicator: categories.map((name) => ({ name })),
      axisLine: { lineStyle: { color: t.border } },
      splitLine: { lineStyle: { color: t.border } },
      // By itself it has light bands, also in the dark theme.
      splitArea: { areaStyle: { color: ['transparent', colorWithAlpha(t.border, 0.25)] } },
      axisName: { color: t.fgMuted, fontSize: 12 },
    },
    series: [
      {
        type: 'radar',
        data: series.map((s, i) => ({
          name: s.name,
          value: s.data,
          itemStyle: { color: s.color ?? t.palette[i % t.palette.length] },
          areaStyle: { opacity: 0.12, color: s.color ?? t.palette[i % t.palette.length] },
          lineStyle: { color: s.color ?? t.palette[i % t.palette.length] },
        })),
      },
    ],
  };
  return (
    <ChartFrame
      type="radar"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={(text) => ({
        columns: [text.category, ...series.map((s) => s.name)],
        rows: categories.map((category, i) => [category, ...series.map((s) => s.data[i])]),
      })}
    />
  );
}

export function GaugeChart({
  value,
  min = 0,
  max = 100,
  label,
  color,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: GaugeChartProps) {
  const t = useChartTheme();
  // 0 of 0 is NaN, as when nothing has loaded yet.
  // And 100 / 3 has more digits than fit: two decimals, or more for a small scale.
  const decimals = Math.min(Math.max(4 - Math.ceil(Math.log10(Math.abs(max - min) || 1)), 2), 20);
  const shown = Number((value || 0).toFixed(decimals));
  const gaugeColor = color ?? t.accent;
  const option = {
    series: [
      {
        type: 'gauge',
        min,
        max,
        progress: { show: true, width: 14, itemStyle: { color: gaugeColor } },
        axisLine: { lineStyle: { width: 14, color: [[1, t.border]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { color: t.fgMuted, fontSize: 11, distance: 20 },
        pointer: { show: false },
        title: {
          show: !!label,
          offsetCenter: [0, '60%'],
          color: t.fgMuted,
          fontSize: 13,
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '30%'],
          color: t.fg,
          fontSize: 28,
          fontWeight: 600,
          formatter: '{value}',
        },
        data: [{ value: shown, name: label ?? '' }],
      },
    ],
  };
  return (
    <ChartFrame
      type="gauge"
      name={ariaLabel ?? label}
      height={height}
      className={className}
      option={option}
      table={nameValueTable([[label ?? '', `${shown} / ${max}`]])}
    />
  );
}

export function HeatmapChart({
  data,
  xLabels,
  yLabels,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: HeatmapChartProps) {
  const t = useChartTheme();
  // By itself it names the column only. ECharts shows it as HTML.
  const formatter = useFormatter(({ dataIndex }: { dataIndex: number }) => {
    const cell = data[dataIndex];
    if (!cell) return '';
    const [x, y, value] = cell;
    const [row, column] = [yLabels[y], xLabels[x]].map((label) =>
      echarts.format.encodeHTML(label ?? ''),
    );
    return `${row}<br/>${column}: <b>${echarts.format.addCommas(value)}</b>`;
  });
  // Not Math.min(...values): a call cannot have a hundred thousand arguments.
  let min = 0;
  let max = 0;
  for (const [, , value] of data) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const option = {
    tooltip: { position: 'top', formatter, ...sharedTooltip(t) },
    grid: { top: 12, right: 20, bottom: 40, left: 60 },
    xAxis: {
      type: 'category',
      data: xLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: t.fgMuted, fontSize: 11 },
    },
    yAxis: {
      type: 'category',
      data: yLabels,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: t.fgMuted, fontSize: 11 },
    },
    visualMap: {
      min,
      max,
      calculable: false,
      show: false,
      inRange: { color: [colorWithAlpha(t.accent, 0.13), t.accent] },
    },
    series: [
      {
        type: 'heatmap',
        data,
        label: { show: false },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.2)' } },
      },
    ],
  };
  return (
    <ChartFrame
      type="heatmap"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={(text) => heatmapTable({ data, xLabels, yLabels }, text)}
    />
  );
}

export function ScatterChart({
  data,
  xLabel,
  yLabel,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: ScatterChartProps) {
  const t = useChartTheme();
  // ECharts shows it as HTML.
  const formatter = useFormatter(({ dataIndex }: { dataIndex: number }) => {
    const point = data[dataIndex];
    if (!point) return '';
    return [
      ...(point.name === undefined ? [] : [point.name]),
      `${xLabel ?? 'X'}: ${String(point.x)}`,
      `${yLabel ?? 'Y'}: ${String(point.y)}`,
    ]
      .map((line) => echarts.format.encodeHTML(line))
      .join('<br/>');
  });
  const option = {
    tooltip: { trigger: 'item', formatter, ...sharedTooltip(t) },
    grid: { top: 12, right: 18, bottom: 36, left: 48 },
    xAxis: {
      type: 'value',
      name: xLabel,
      nameTextStyle: { color: t.fgMuted },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: t.border } },
      axisLabel: { color: t.fgMuted, fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      name: yLabel,
      nameTextStyle: { color: t.fgMuted },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: t.border } },
      axisLabel: { color: t.fgMuted, fontSize: 12 },
    },
    series: [
      {
        type: 'scatter',
        data: data.map((d) => ({ value: [d.x, d.y], symbolSize: d.size ?? 8 })),
        itemStyle: { color: t.accent, opacity: 0.8 },
      },
    ],
  };
  return (
    <ChartFrame
      type="scatter"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={(text) => scatterTable({ data, xLabel, yLabel }, text)}
    />
  );
}

export function FunnelChart({
  data,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: FunnelChartProps) {
  const t = useChartTheme();
  const option = {
    tooltip: { trigger: 'item', ...sharedTooltip(t) },
    series: [
      {
        type: 'funnel',
        left: '10%',
        width: '80%',
        sort: 'descending',
        gap: 4,
        label: { show: true, position: 'inside', fontSize: 12 },
        itemStyle: { borderColor: t.bg },
        data: data.map((d, i) => ({
          name: d.name,
          value: d.value,
          label: { color: t.paletteText[i % t.paletteText.length] },
          itemStyle: { color: t.palette[i % t.palette.length] },
        })),
      },
    ],
  };
  return (
    <ChartFrame
      type="funnel"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={nameValueTable(data.map((d) => [d.name, d.value]))}
    />
  );
}

/** A node and those in it, which have its color. */
const withLabelColor = (node: TreemapNode, color: string | undefined): object => ({
  ...node,
  label: { color },
  ...(node.children && {
    children: node.children.map((child) => withLabelColor(child, color)),
  }),
});

export function TreemapChart({
  data,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: TreemapChartProps) {
  const t = useChartTheme();
  const option = {
    tooltip: { ...sharedTooltip(t) },
    series: [
      {
        type: 'treemap',
        data: data.map((d, i) => ({
          ...withLabelColor(d, t.paletteText[i % t.paletteText.length]),
          itemStyle: { color: t.palette[i % t.palette.length] },
        })),
        label: { show: true, fontSize: 12 },
        breadcrumb: { show: false },
        roam: false,
        // A click would move the map out of view, and nothing leads back.
        nodeClick: false,
      },
    ],
  };
  return (
    <ChartFrame
      type="treemap"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={nameValueTable(treemapRows(data))}
    />
  );
}

export function WaterfallChart({
  data: steps,
  height = 280,
  className,
  'aria-label': ariaLabel,
}: WaterfallChartProps) {
  const t = useChartTheme();

  // A decrease goes down, with or without a minus sign.
  const data = steps.map((d) => (d.type === 'decrease' ? { ...d, value: -Math.abs(d.value) } : d));

  const bases: number[] = [];
  const deltas: number[] = [];
  let running = 0;
  for (const d of data) {
    if (d.type === 'total') {
      bases.push(0);
      deltas.push(d.value);
      // The next steps go on from here.
      running = d.value;
    } else {
      bases.push(d.value < 0 ? running + d.value : running);
      deltas.push(Math.abs(d.value));
      running += d.value;
    }
  }

  const colors = data.map((d) => {
    if (d.type === 'total') return t.accent;
    return d.value >= 0 ? t.success : t.danger;
  });

  // By itself it would list the invisible bar too, and every step without its sign.
  const formatter = useFormatter(([bar]: { dataIndex: number }[]) => {
    const step = bar && data[bar.dataIndex];
    if (!step) return '';
    const value = echarts.format.addCommas(step.value);
    return `${echarts.format.encodeHTML(step.name)}: <b>${value}</b>`;
  });
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter,
      ...sharedTooltip(t),
    },
    grid: { top: 12, right: 18, bottom: 36, left: 44 },
    xAxis: {
      type: 'category',
      data: data.map((d) => d.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: t.fgMuted, fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: t.border } },
      axisLabel: { color: t.fgMuted, fontSize: 12 },
    },
    series: [
      {
        type: 'bar',
        stack: 'waterfall',
        // A step that crosses zero starts below it.
        stackStrategy: 'all',
        itemStyle: { color: 'transparent', borderColor: 'transparent' },
        data: bases,
        silent: true,
      },
      {
        type: 'bar',
        stack: 'waterfall',
        stackStrategy: 'all',
        barMaxWidth: 40,
        data: deltas.map((v, i) => ({
          value: v,
          itemStyle: { color: colors[i], borderRadius: [4, 4, 0, 0] },
        })),
      },
    ],
  };
  return (
    <ChartFrame
      type="waterfall"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={nameValueTable(data.map((d) => [d.name, d.value]))}
    />
  );
}

/**
 * The flows that the chart can draw: between two nodes that are there, and never back to where a flow
 * came from. ECharts throws on the others.
 */
function drawableLinks(nodes: SankeyChartProps['nodes'], links: SankeyChartProps['links']) {
  const targets = new Map(nodes.map(({ name }) => [name, new Set<string>()]));
  const leadsTo = (from: string, to: string): boolean => {
    // Each node once: there can be millions of ways through a few layers.
    const reached = new Set([from]);
    for (const node of reached) {
      if (node === to) return true;
      for (const next of targets.get(node) ?? []) reached.add(next);
    }
    return false;
  };
  return links.filter(({ source, target }) => {
    if (!targets.has(source) || !targets.has(target) || leadsTo(target, source)) return false;
    targets.get(source)?.add(target);
    return true;
  });
}

export interface SankeyChartProps extends ChartNameProps {
  /** Named nodes referenced by links. */
  nodes: { name: string }[];
  /**
   * Flows between nodes, weighted by `value`. One that leads back to an earlier node, or to a name
   * that is not in `nodes`, is only in the table for screen readers.
   */
  links: { source: string; target: string; value: number }[];
  /** Chart height in pixels. */
  height?: number;
  className?: string;
}

export function SankeyChart({
  nodes,
  links,
  height = 320,
  className,
  'aria-label': ariaLabel,
}: SankeyChartProps) {
  const t = useChartTheme();
  const option = {
    tooltip: { trigger: 'item', triggerOn: 'mousemove', ...sharedTooltip(t) },
    series: [
      {
        type: 'sankey',
        data: nodes
          .filter((n, i) => nodes.findIndex(({ name }) => name === n.name) === i)
          .map((n, i) => ({
            ...n,
            itemStyle: { color: t.palette[i % t.palette.length] },
          })),
        links: drawableLinks(nodes, links),
        emphasis: { focus: 'adjacency' },
        lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.35 },
        label: { color: t.fg, fontSize: 12 },
        nodeWidth: 14,
        nodeGap: 12,
      },
    ],
  };
  return (
    <ChartFrame
      type="sankey"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      table={(text) => ({
        columns: [text.from, text.to, text.value],
        rows: links.map((link) => [link.source, link.target, link.value]),
      })}
    />
  );
}

export interface CandlestickDatum {
  date: string;
  open: number;
  close: number;
  low: number;
  high: number;
  volume?: number;
}

export interface CandlestickChartProps extends ChartNameProps {
  /** OHLC data points. */
  data: CandlestickDatum[];
  /** Chart height in pixels. */
  height?: number;
  /** Render a volume sub-chart below the candles. */
  showVolume?: boolean;
  /** Show the zoom/pan data slider. */
  showZoom?: boolean;
  className?: string;
}

export function CandlestickChart({
  data,
  height = 360,
  showVolume = false,
  showZoom = true,
  className,
  'aria-label': ariaLabel,
}: CandlestickChartProps) {
  const t = useChartTheme();
  const text = useMessages('chart', chartText);
  const dates = data.map((d) => d.date);
  const candles = data.map((d) => [d.open, d.close, d.low, d.high]);
  const volumes = data.map((d, i) => ({
    value: d.volume ?? 0,
    itemStyle: {
      color: colorWithAlpha(d.close >= d.open ? t.success : t.danger, 0.45),
    },
    index: i,
  }));
  const hasVolume = showVolume && data.some((d) => d.volume != null);

  const option = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' }, ...sharedTooltip(t) },
    grid: hasVolume
      ? [
          { top: 12, right: 18, bottom: '32%', left: 56 },
          { top: '74%', right: 18, bottom: showZoom ? 48 : 16, left: 56 },
        ]
      : [{ top: 12, right: 18, bottom: showZoom ? 48 : 28, left: 56 }],
    xAxis: (hasVolume ? [0, 1] : [0]).map((gridIndex) => ({
      type: 'category',
      gridIndex,
      data: dates,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: gridIndex === 0 ? { color: t.fgMuted, fontSize: 11 } : { show: false },
    })),
    yAxis: (hasVolume ? [0, 1] : [0]).map((gridIndex) => ({
      type: 'value',
      gridIndex,
      // Bars start at zero, or the smallest volume has none.
      scale: gridIndex === 0,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: gridIndex === 0 ? { lineStyle: { color: t.border } } : { show: false },
      axisLabel: gridIndex === 0 ? { color: t.fgMuted, fontSize: 11 } : { show: false },
    })),
    dataZoom: showZoom
      ? [
          { type: 'inside', xAxisIndex: hasVolume ? [0, 1] : [0] },
          {
            type: 'slider',
            xAxisIndex: hasVolume ? [0, 1] : [0],
            height: 18,
            bottom: 8,
            borderColor: t.border,
            fillerColor: colorWithAlpha(t.accent, 0.12),
            handleStyle: { color: t.accent },
            textStyle: { color: t.fgMuted, fontSize: 10 },
          },
        ]
      : [],
    series: [
      {
        type: 'candlestick',
        // For the tooltip, which is in English otherwise. The first one is the date.
        dimensions: [
          null,
          { name: 'open', displayName: text.open },
          { name: 'close', displayName: text.close },
          { name: 'lowest', displayName: text.low },
          { name: 'highest', displayName: text.high },
        ],
        encode: { tooltip: ['open', 'close', 'lowest', 'highest'] },
        data: candles,
        itemStyle: {
          color: t.success,
          color0: t.danger,
          borderColor: t.success,
          borderColor0: t.danger,
        },
      },
      ...(hasVolume
        ? [
            {
              type: 'bar',
              name: text.volume,
              xAxisIndex: 1,
              yAxisIndex: 1,
              data: volumes,
              barMaxWidth: 8,
            },
          ]
        : []),
    ],
  };
  return (
    <ChartFrame
      type="candlestick"
      name={ariaLabel}
      height={height}
      className={className}
      option={option}
      zoomDates={showZoom && dates}
      table={() => ({
        columns: [
          text.date,
          text.open,
          text.close,
          text.low,
          text.high,
          ...(hasVolume ? [text.volume] : []),
        ],
        rows: data.map((d) => [
          d.date,
          d.open,
          d.close,
          d.low,
          d.high,
          ...(hasVolume ? [d.volume] : []),
        ]),
      })}
    />
  );
}
